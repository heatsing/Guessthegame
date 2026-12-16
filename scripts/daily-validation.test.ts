import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { readFile, readdir } from "node:fs/promises";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";
import type { Query } from "./daily-d1";
import { inventory, publish, status } from "./daily-publisher";
import { colorView } from "../lib/color/challenge";
import { validateEdition } from "./daily-validation";

const date = "2000-01-01";
const checkedAt = "2000-01-02T08:00:00+08:00";
const digest = (data: unknown) => createHash("sha256").update(JSON.stringify(data)).digest("hex");
const colorHash = digest(Array.from({ length: 4 }, (_, i) => colorView(date, i + 1).leaf));
const games = ["guess-the-movie", "guess-the-book", "guess-the-word", "yes-or-no"];

function fixture(index: number) {
  const prefix = "MBWL"[Math.floor(index / 7)];
  const suffix = "0" + (index % 7 + 1);
  const slot = prefix + suffix;
  const clue = 'Quoted "detail", ' + slot;
  const reason = "Distinct detail " + slot;
  const answer = prefix === "W" ? String.fromCharCode(97 + index).repeat(5) : "Synthetic title " + slot;
  const config = prefix === "L"
    ? { type: "boolean", answer: index % 2 === 0 }
    : { type: "title", answer, aliases: prefix === "B" ? ["Alias " + slot] : [] };
  return {
    id: prefix + "000101-" + suffix,
    slot,
    release_date: date,
    revision: "1",
    game_slug: games[Math.floor(index / 7)],
    question_key: "test-" + slot.toLowerCase(),
    difficulty: "easy",
    prompt: (prefix === "W" ? "Noun, 5 letters. " : "") + clue + " – café?",
    hints: JSON.stringify(["Broad " + slot, "Specific " + slot]),
    answer_config: JSON.stringify(config),
    key_clues: JSON.stringify([clue]),
    why_it_matters: reason,
    explanation: clue + "\n" + reason,
    sources: JSON.stringify([{ url: "https://example.org/test", label: "Test" }]),
    review_status: "pending_human_review",
    content_sha256: "",
  };
}

type RecordRow = ReturnType<typeof fixture>;

function release(change?: (rows: RecordRow[]) => void) {
  const rows = Array.from({ length: 28 }, (_, i) => fixture(i));
  change?.(rows);
  for (const row of rows) {
    const config = JSON.parse(row.answer_config);
    // Specify the editor's canonical key order separately from the production sorting helper.
    row.content_sha256 = digest({
      answer_config: { aliases: config.aliases, answer: config.answer, type: config.type },
      difficulty: row.difficulty,
      explanation: row.explanation,
      game_slug: row.game_slug,
      hints: JSON.parse(row.hints),
      prompt: row.prompt,
      question_key: row.question_key,
      sources: [{ label: "Test", url: "https://example.org/test" }],
    });
  }
  const review = {
    date, colorHash, checkedAt, catalogVersion: 12, status: "queued", deduplication: "passed",
    rows: rows.map((row) => ({
      id: row.id, slot: row.slot, revision: Number(row.revision), checkedAt,
      contentHash: row.content_sha256, status: "passed",
    })),
  };
  const quote = (field: string) => '"' + field.replaceAll('"', '""') + '"';
  const csv = [
    Object.keys(rows[0]).join(","),
    ...rows.reverse().map((row) => Object.values(row).map(quote).join(",")),
  ].join("\r\n");
  return { csv: "\uFEFF" + csv, review };
}

const { csv, review } = release();
const edition = validateEdition(csv, review);
assert.equal(edition.date, date);
assert.equal(edition.catalogVersion, 12);
assert.equal(edition.colorHash, colorHash);
assert.deepEqual(edition.rows.map((row) => row.slot), review.rows.map((row) => row.slot));
assert.equal(edition.rows[0].contentHash, review.rows[0].contentHash);
assert.equal(edition.rows[0].question.explanation, fixture(0).explanation);
assert.throws(() => validateEdition(csv, undefined));
assert.throws(() => validateEdition(csv, { ...review, status: "revoked" }));
assert.throws(() => validateEdition(csv, { ...review, deduplication: "unknown" }));
assert.throws(() => validateEdition(csv, { ...review, date: "2000-01-02" }));
assert.throws(() => validateEdition(csv, { ...review, date: "2000-02-31" }));
assert.throws(() => validateEdition(csv, { ...review, colorHash: "0".repeat(64) }));
assert.throws(() => validateEdition(csv, { ...review, checkedAt: "not a date" }));
assert.throws(() => validateEdition(csv, { ...review, checkedAt: "2999-01-01T00:00:00Z" }));
for (const catalogVersion of [undefined, -1, 0.2, Number.MAX_SAFE_INTEGER + 1]) {
  assert.throws(() => validateEdition(csv, { ...review, catalogVersion }));
}
assert.throws(() => validateEdition(csv, { ...review, rows: review.rows.slice(1) }));
for (const patch of [
  { revision: 2 }, { status: "withdrawn" }, { revoked: true }, { contentHash: "0".repeat(64) },
  { checkedAt: "2000-01-02T01:00:00Z" }, { id: review.rows[1].id }, { slot: "M07" },
]) {
  const rows = [{ ...review.rows[0], ...patch }, ...review.rows.slice(1)];
  assert.throws(() => validateEdition(csv, { ...review, rows }));
}
assert.throws(() => validateEdition(csv.replace("café", "edited"), review), /content_sha256/);
assert.throws(() => validateEdition(csv.replace("café?", "café? "), review), /content_sha256/);
assert.throws(() => validateEdition(csv.replace("Broad ", " Broad "), review), /hints/);
assert.throws(() => validateEdition(csv.replace("pending_human_review", "rejected"), review));
assert.throws(() => validateEdition(csv.replace("pending_human_review", "revoked"), review));
assert.throws(() => validateEdition(csv.replace("key_clues", "hints"), review));
assert.throws(() => validateEdition(csv.replace("Synthetic title", "raw private input"), review), (e) =>
  e instanceof Error && !e.message.includes("raw private input"));

function reject(change: (rows: RecordRow[]) => void) {
  const malformed = release(change);
  assert.throws(() => validateEdition(malformed.csv, malformed.review));
}
reject((rows) => { rows.pop(); });
reject((rows) => { rows[0].slot = rows[1].slot; });
reject((rows) => { rows[0].id = rows[1].id; });
reject((rows) => { rows[0].release_date = "1999-12-31"; });
reject((rows) => { rows[0].question_key = rows[9].question_key; });
reject((rows) => { rows[0].game_slug = "guess-the-book"; });
reject((rows) => { rows[0].prompt = rows[1].prompt.toUpperCase(); });
reject((rows) => { rows[0].hints = '["repeated","REPEATED"]'; });
reject((rows) => { rows[0].hints = '["only"]'; });
reject((rows) => { rows[0].key_clues = '["absent"]'; });
reject((rows) => { rows[0].explanation = rows[0].why_it_matters; });
reject((rows) => { rows[0].why_it_matters = "absent"; });
reject((rows) => { rows[1].answer_config = rows[0].answer_config; });
reject((rows) => { rows[14].prompt = rows[14].prompt.replace("5 letters", "4 letters"); });
reject((rows) => { rows[26].answer_config = rows[0].answer_config; });
console.log("Daily edition validation passed.");

// Existing daily editions retain typographic variants in their content hash.
const typography = release(rows => {
  rows[7].answer_config = JSON.stringify({type: "title", answer: "A's", aliases: ["A’s"]});
});
assert.equal(validateEdition(typography.csv, typography.review).rows.length, 28);
reject(rows => { rows[7].answer_config = JSON.stringify({type: "title", answer: "A's", aliases: ["a's"]}); });
reject(rows => { rows[7].answer_config = JSON.stringify({type: "title", answer: "A's", aliases: ["A's"]}); });

async function testPublisher() {
  const platform = await getPlatformProxy<CloudflareEnv>({ persist: false, remoteBindings: false });
  try {
    const db = platform.env.PLAY_DB;
    for (const name of (await readdir("migrations/play")).filter(n => n.endsWith(".sql")).sort()) {
      const sql = await readFile("migrations/play/" + name, "utf8");
      await db.batch(unstable_splitSqlQuery(sql).map(statement => db.prepare(statement)));
    }
    const query: Query = async (sql, params = []) => {
      const statement = db.prepare(sql);
      return (await (params.length ? statement.bind(...params) : statement).all<Record<string, unknown>>()).results;
    };
    assert.deepEqual(await inventory(query), { catalogVersion: 0, rows: [] });
    await assert.rejects(publish(query, date, csv, review)); // stale inventory
    assert.equal((await status(query, date)).state, "missing");
    const checked = { ...review, catalogVersion: 0 };
    const intercept: Query = async (sql, params) => {
      if (sql.includes("SET published_at")) {
        await query("UPDATE daily_editions SET review = json_set(review, '$.status', 'held') WHERE day = ?", [date]);
      }
      return query(sql, params);
    };
    await assert.rejects(publish(intercept, date, csv, checked));
    assert.equal((await inventory(query)).rows.length, 0);
    await assert.rejects(publish(query, date, csv, checked));
    const staged = await status(query, date);
    assert.ok("stageToken" in staged && staged.stageToken);
    let attempts = 0;
    const lostReply: Query = async (sql, params) => {
      const result = await query(sql, params);
      if (sql.includes("SET published_at")) {
        attempts++;
        throw new Error("Simulated timeout");
      }
      return result;
    };
    const published = await publish(lostReply, date, csv, checked, staged.stageToken);
    assert.equal(published.verifiedSlots, 28);
    assert.equal((await status(query, date)).state, "published");
    assert.deepEqual(await publish(lostReply, date, csv, checked), published);
    assert.equal(attempts, 1);
    await assert.rejects(publish(query, date, typography.csv, { ...typography.review, catalogVersion: 0 }));
    assert.equal((await inventory(query)).rows.length, 28);
    console.log("Private inventory, stage conflicts, receipts, idempotency and reconciliation passed.");
  } finally {
    await platform.dispose();
  }
}

testPublisher().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
