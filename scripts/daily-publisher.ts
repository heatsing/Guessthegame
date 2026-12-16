import { createHash } from "node:crypto";

import { dailyDate } from "../lib/daily";
import type { Query } from "./daily-d1";
import { validateEdition } from "./daily-validation";

function hash(data: unknown) {
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

async function version(query: Query) {
  const [row] = await query("SELECT version FROM daily_catalog WHERE id = 1");
  if (!row || typeof row.version !== "number" || !Number.isSafeInteger(row.version)) throw new Error("No inventory");
  return row.version;
}

// The editorial job checks every revision, including archived material. A
// changing inventory is never returned as a stable snapshot.
export async function inventory(query: Query) {
  const catalogVersion = await version(query);
  const rows = [];
  for (;;) {
    const part = await query(`
      SELECT q.id, q.game_slug, q.question_key, q.difficulty, q.status, q.published_revision,
        v.revision, v.prompt, v.hints_json, v.answer_config_json, v.explanation, v.sources_json, v.invalidated_at
      FROM questions q LEFT JOIN question_revisions v ON q.id = v.question_id
      ORDER BY q.id, v.revision LIMIT 100 OFFSET ?
    `, [rows.length]);
    rows.push(...part);
    if (!part.length) break;
  }
  if (catalogVersion !== await version(query)) throw new Error("Inventory changed");
  return { catalogVersion, rows };
}

async function readEdition(query: Query, day: string) {
  const [row] = await query(`
    SELECT e.digest, e.items, e.review, e.catalog_version, e.color_hash, e.published_at, e.revoked_at,
      a.digest AS active FROM daily_editions e LEFT JOIN active_editions a ON e.day = a.day WHERE e.day = ?
  `, [day]);
  return row;
}

export async function status(query: Query, day: string) {
  const row = await readEdition(query, day);
  if (!row) return { day, state: "missing" };
  const state = row.active ? "published" : row.revoked_at !== null || row.published_at !== null ? "blocked" : "staged";
  return { day, state, digest: row.digest, publishedAt: row.published_at,
    ...(state === "staged" ? { stageToken: hash(row) } : {}) };
}

export async function publish(query: Query, day: string, csv: string, review: unknown, replaceStage?: string) {
  const { date, rows, catalogVersion, colorHash } = validateEdition(csv, review);
  if (day !== date || date > dailyDate()) throw new Error("Wrong date");
  const slots = rows.map(({ id, slot, revision, contentHash }) => ({ id, slot, revision, contentHash }));
  const digest = hash({ date, colorHash, slots });
  const items = JSON.stringify(rows);
  const decision = JSON.stringify(review);
  if (!decision) throw new Error("No decision");

  async function receipt() {
    // Read all pointers and the active state in one snapshot. Never count
    // planned changes, returned rows from UPDATE, or pool size as a receipt.
    const actual = await query(`
      SELECT e.published_at, s.slot, s.item_id, s.revision, s.content_hash
      FROM active_editions e JOIN daily_slots s ON s.day = e.day
      WHERE e.day = ? AND e.digest = ? AND e.color_hash = ?
    `, [date, digest, colorHash]);
    if (actual.length !== slots.length || !slots.every(expected => actual.some(row =>
      row.item_id === expected.id && row.slot === expected.slot && row.revision === expected.revision &&
      row.content_hash === expected.contentHash && typeof row.published_at === "number"))) {
      throw new Error("No matching receipt");
    }
    return { day, digest, publishedAt: actual[0].published_at, verifiedSlots: slots.length };
  }

  const before = await readEdition(query, date);
  if (before?.active) return receipt();
  if (before && (before.revoked_at !== null || before.published_at !== null)) throw new Error("Blocked");
  if (before && (before.items !== items || before.review !== decision) && replaceStage !== hash(before)) {
    throw new Error("Different staged edition");
  }

  try {
    // Private staging cannot make a question playable. Replacing an obsolete
    // stage requires the previously observed snapshot, never a blind upsert.
    if (!before && !replaceStage) {
      await query(`
        INSERT INTO daily_editions(day,digest,color_hash,catalog_version,items,review)
        SELECT ?,?,?,?,?,? WHERE ? = (SELECT version FROM daily_catalog WHERE id = 1)
          AND ? <= date('now', '+8 hours')
      `, [day, digest, colorHash, catalogVersion, items, decision, catalogVersion, day]);
    } else if (before && replaceStage && replaceStage === hash(before)) {
      await query(`
        UPDATE daily_editions SET digest=?, color_hash=?, catalog_version=?, items=?, review=?
        WHERE day=? AND digest=? AND items=? AND review=? AND color_hash=? AND catalog_version=?
          AND revoked_at IS NULL AND published_at IS NULL
          AND ? = (SELECT version FROM daily_catalog WHERE id = 1)
      `, [digest, colorHash, catalogVersion, items, decision, day, String(before.digest), String(before.items),
        String(before.review), String(before.color_hash), Number(before.catalog_version), catalogVersion]);
    }
    await query(`
      UPDATE daily_editions SET published_at = unixepoch() * 1000
      WHERE day=? AND digest=? AND color_hash=? AND catalog_version=? AND items=? AND review=?
        AND published_at IS NULL AND revoked_at IS NULL AND day <= date('now', '+8 hours')
        AND catalog_version = (SELECT version FROM daily_catalog WHERE id = 1)
    `, [date, digest, colorHash, catalogVersion, items, decision]);
  } catch {
    // A timeout or competing publisher may have committed the exact set.
    // Reconcile with a read only. No retry here and no unredacted SQL errors.
    return receipt();
  }
  return receipt();
}
