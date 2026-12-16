import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";

import { colorView } from "../lib/color/challenge";
import { dailyIngest } from "../lib/daily-ingest";

const origin = "https://guessthegame.net";
const sha256 = (input: string) => createHash("sha256").update(input, "utf8").digest("hex");

// Same synthetic CSV shape and canonical hash order as daily-validation.test.ts.
function fixture(date: string, catalogVersion: number) {
  const checkedAt = "2000-02-01T00:00:00Z";
  const games = ["guess-the-movie", "guess-the-book", "guess-the-word", "yes-or-no"];
  const rows = Array.from({ length: 28 }, (_, index) => {
    const group = Math.floor(index / 7);
    const prefix = "MBWL"[group];
    const slot = prefix + "0" + (index % 7 + 1);
    const clue = 'Quoted "detail", ' + slot;
    const reason = "Distinct detail " + slot;
    const answer = prefix === "W" ? String.fromCharCode(97 + index).repeat(5) : "Synthetic title " + slot;
    const question = {
      answer_config: prefix === "L" ? { answer: index % 2 === 0, type: "boolean" } : { aliases: [], answer, type: "title" },
      difficulty: "easy", explanation: clue + "\n" + reason, game_slug: games[group],
      hints: ["Broad " + slot, "Specific " + slot],
      prompt: (prefix === "W" ? "Noun, 5 letters. " : "") + clue + " – café?",
      question_key: "test-" + slot.toLowerCase(), sources: [{ label: "Test", url: "https://example.org/test" }],
    };
    return {
      id: prefix + date.slice(2).replaceAll("-", "") + "-" + slot.slice(1),
      slot, release_date: date, revision: "1", ...question, key_clues: [clue], why_it_matters: reason,
      review_status: "pending_auto_review", content_sha256: sha256(JSON.stringify(question)),
    };
  });
  const quote = (field: unknown) => '"' + (typeof field === "string" ? field : JSON.stringify(field)).replaceAll('"', '""') + '"';
  const csv = "\uFEFF" + [
    Object.keys(rows[0]).join(","),
    ...rows.map(row => Object.values(row).map(quote).join(",")),
  ].join("\r\n");
  const review = {
    date, catalogVersion, checkedAt, status: "queued", deduplication: "passed",
    colorHash: sha256(JSON.stringify(Array.from({ length: 4 }, (_, i) => colorView(date, i + 1).leaf))),
    rows: rows.map(({ id, slot, content_sha256 }) => ({
      id, slot, revision: 1, contentHash: content_sha256, checkedAt, status: "passed",
    })),
  };
  return JSON.stringify({ nonce: randomBytes(32).toString("hex"), csv, review });
}

async function testIngest() {
  const platform = await getPlatformProxy<CloudflareEnv>({ persist: false, remoteBindings: false });
  const db = platform.env.PLAY_DB;
  async function send(payload: string, source = origin) {
    const body = new FormData();
    body.set("edition", new Blob([payload], { type: "application/json" }), "edition.json");
    const request = new Request(origin + "/ops/daily-ingest", { method: "POST", headers: { Origin: source }, body });
    request.headers.set("Content-Length", String((await request.clone().arrayBuffer()).byteLength));
    return dailyIngest(request, db);
  }
  async function permit(day: string, payload: string, version = 0) {
    await db.prepare(`
      INSERT INTO daily_permits (day, payload_sha256, catalog_version, expires_at)
      VALUES (?, ?, ?, unixepoch()+600)
    `).bind(day, sha256(payload), version).run();
  }
  async function snapshot() {
    return db.prepare(`
      SELECT version, (SELECT count(*) FROM questions) AS questions,
        (SELECT count(*) FROM question_revisions) AS revisions,
        (SELECT count(*) FROM daily_slots) AS slots,
        (SELECT count(*) FROM daily_editions) AS editions,
        (SELECT count(*) FROM daily_permits WHERE used_at IS NOT NULL) AS consumed,
        (SELECT count(*) FROM active_editions) AS active
      FROM daily_catalog WHERE id = 1
    `).first();
  }
  try {
    for (const name of (await readdir("migrations/play")).filter(n => n.endsWith(".sql")).sort()) {
      const sql = await readFile("migrations/play/" + name, "utf8");
      await db.batch(unstable_splitSqlQuery(sql).map(statement => db.prepare(statement)));
    }
    const stale = fixture("2000-01-04", 0);
    await permit("2000-01-04", stale);
    await db.prepare("UPDATE daily_catalog SET version=version+1 WHERE id=1").run();
    const initial = await snapshot();
    assert.ok((await send(stale)).status >= 400, "catalog changed after authorizing the file");
    const day = "2000-01-01";
    const valid = fixture(day, 1);
    assert.ok((await send(valid)).status >= 400, "unregistered file");
    await permit("2000-01-02", "{", 1);
    assert.ok((await send("{")).status >= 400, "malformed JSON");
    const revoked = fixture("2000-01-03", 1);
    await permit("2000-01-03", revoked, 1);
    await db.prepare("UPDATE daily_permits SET revoked_at=unixepoch() WHERE payload_sha256=?").bind(sha256(revoked)).run();
    assert.ok((await send(revoked)).status >= 400, "revoked permit");
    const expired = fixture("2000-01-06", 1);
    await db.prepare(`
      INSERT INTO daily_permits (day, payload_sha256, catalog_version, issued_at, expires_at)
      VALUES (?, ?, 1, unixepoch()-660, unixepoch()-60)
    `).bind("2000-01-06", sha256(expired)).run();
    assert.equal((await send(expired)).status, 403, "expired permit");
    const altered = fixture("2000-01-05", 1).replace("café", "edited");
    await permit("2000-01-05", altered, 1);
    assert.ok((await send(altered)).status >= 400, "invalid content hash despite matching file permit");
    await permit(day, valid, 1);
    assert.ok((await send(valid + "\n")).status >= 400, "equivalent JSON with different file digest");
    assert.ok((await send(valid, "https://example.org")).status >= 400, "wrong origin");
    assert.deepEqual(await snapshot(), initial);

    // Fail on the fifteenth slot, after the edition has already been staged.
    await db.prepare(`
      CREATE TRIGGER test_abort_mid_publish BEFORE INSERT ON daily_slots
      WHEN (SELECT count(*) FROM daily_slots WHERE day = NEW.day) = 14
      BEGIN SELECT RAISE(ABORT, 'Simulated interruption'); END
    `).run();
    assert.equal((await send(valid)).status, 503);
    assert.deepEqual(await snapshot(), initial, "rollback includes staging, slots, catalog and permit");
    assert.deepEqual(await db.prepare("SELECT used_at FROM daily_permits WHERE payload_sha256=?")
      .bind(sha256(valid)).first(), { used_at: null });
    await db.prepare("DROP TRIGGER test_abort_mid_publish").run();
    assert.equal((await send(valid)).status, 200);
    assert.equal((await snapshot())?.consumed, 1, "retry consumes one permit");
    const actual = await db.prepare(`
      SELECT s.item_id AS id, s.slot, s.revision, s.content_hash AS contentHash
      FROM active_editions e JOIN daily_slots s ON e.day = s.day WHERE e.day = ?
    `).bind(day).all<{ id: string; slot: string; revision: number; contentHash: string }>();
    assert.equal(actual.results.length, 28);
    for (const { id, slot, revision, contentHash } of JSON.parse(valid).review.rows) {
      assert.deepEqual(actual.results.find((row: { slot: string }) => row.slot === slot), { id, slot, revision, contentHash });
    }
    const published = await snapshot();
    const replay = await send(valid);
    assert.ok(replay.status === 200 || (replay.status >= 400 && replay.status < 500));
    assert.deepEqual(await snapshot(), published, "replay must not publish twice");
    console.log("Local daily ingest permits, validation, active slots and replay passed.");
  } finally {
    await platform.dispose();
  }
}

testIngest().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
