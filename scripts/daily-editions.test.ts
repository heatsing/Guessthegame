import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";

import { colorView } from "../lib/color/challenge";
import { QuestionStore } from "../lib/play/store";

const games = ["guess-the-movie", "guess-the-book", "guess-the-word", "yes-or-no"];
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

function edition(day: string, catalogVersion: number) {
  const colorHash = digest(Array.from({ length: 4 }, (_, i) => colorView(day, i + 1).leaf));
  const checkedAt = "2000-02-01T00:00:00Z";
  const items = games.flatMap((gameSlug, index) => Array.from({ length: 7 }, (_, i) => {
    const slot = "MBWL"[index] + "0" + (i + 1);
    const id = slot[0] + day.slice(2).replaceAll("-", "") + "-" + slot.slice(1);
    const question = {
      gameSlug, questionKey: "fixture-" + id.toLowerCase(), difficulty: "medium",
      prompt: "Synthetic " + slot, hints: ["Hint one", "Hint two"],
      answerConfig: gameSlug === "yes-or-no"
        ? { type: "boolean", answer: true }
        : { type: "title", answer: id, aliases: [] },
      explanation: "Fixture", sources: [],
    };
    return { id, slot, revision: i + 1, contentHash: digest(question), question };
  }));
  const review = {
    date: day, checkedAt, catalogVersion, colorHash, status: "queued", deduplication: "passed",
    rows: items.map(({ id, slot, revision, contentHash }) => ({
      id, slot, revision, contentHash, status: "passed", checkedAt,
    })),
  };
  // Reading in insertion order would now produce the wrong sequence in every game.
  return { day, items: items.reverse(), review };
}

async function testEditions() {
  const platform = await getPlatformProxy<CloudflareEnv>({ persist: false, remoteBindings: false });
  const db = platform.env.PLAY_DB;
  const store = new QuestionStore(db);

  async function inventory() {
    return db.prepare(`
      SELECT version, (SELECT count(*) FROM questions) AS questions,
        (SELECT count(*) FROM question_revisions) AS revisions,
        (SELECT count(*) FROM daily_slots) AS slots
      FROM daily_catalog WHERE id = 1
    `).first<{ version: number; questions: number; revisions: number; slots: number }>();
  }

  async function stage(data: ReturnType<typeof edition>) {
    const { day, items, review } = data;
    await db.prepare(`
      INSERT INTO daily_editions (day, digest, color_hash, catalog_version, items, review)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(day, digest(data), review.colorHash, review.catalogVersion, JSON.stringify(items), JSON.stringify(review)).run();
  }

  function publish(day: string) {
    return db.prepare("UPDATE daily_editions SET published_at = ? WHERE day = ? AND published_at IS NULL")
      .bind(Date.now(), day).run();
  }

  async function expectBlocked(day: string, reason: RegExp) {
    const before = await inventory();
    await assert.rejects(publish(day), reason);
    assert.deepEqual(await inventory(), before);
    assert.deepEqual(await db.prepare("SELECT published_at FROM daily_editions WHERE day = ?").bind(day).first(),
      { published_at: null });
    assert.equal(await store.editionStatus(day), "blocked");
  }

  try {
    const migrations = (await readdir("migrations/play")).filter(name => name.endsWith(".sql")).sort();
    for (const name of migrations) {
      const sql = await readFile("migrations/play/" + name, "utf8");
      await db.batch(unstable_splitSqlQuery(sql).map(statement => db.prepare(statement)));
    }
    const triggers = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'").all<{ name: string }>();
    for (const expected of ["daily_publish", "daily_withdraw", "daily_fixed_version", "daily_stage_only"]) {
      assert.ok(triggers.results.some((row: { name: string }) => row.name === expected), expected);
    }

    const missing = edition("2000-01-01", 0);
    missing.review.rows.pop();
    await stage(missing);
    await expectBlocked(missing.day, /Stale or incomplete/);

    const rejected = edition("2000-01-02", 0);
    rejected.review.rows[9].status = "revoked";
    await stage(rejected);
    await expectBlocked(rejected.day, /Stale or incomplete/);

    const changed = edition("2000-01-03", 0);
    changed.items[0].revision++;
    await stage(changed);
    await expectBlocked(changed.day, /Stale or incomplete/);

    const future = edition("2999-12-31", 0);
    await stage(future);
    await expectBlocked(future.day, /Stale or incomplete/);

    const withdrawn = edition("2000-01-04", 0);
    await stage(withdrawn);
    await db.prepare("UPDATE daily_editions SET revoked_at = 1 WHERE day = ?").bind(withdrawn.day).run();
    await expectBlocked(withdrawn.day, /Edition is final/);

    // Collide at the last INSERT (daily_slots) after both question tables were written.
    const duplicate = edition("2000-01-05", 0);
    duplicate.items[27].id = duplicate.items[26].id;
    duplicate.review.rows[0].id = duplicate.review.rows[1].id;
    await stage(duplicate);
    await expectBlocked(duplicate.day, /UNIQUE constraint failed: daily_slots.item_id/);

    const stale = edition("2000-01-06", 0);
    await stage(stale);
    const modified = edition("2000-01-08", 0);
    modified.items[3].contentHash = digest("modified");
    await stage(modified);
    await expectBlocked(modified.day, /Stale or incomplete/);

    const approved = edition("2000-01-07", 0);
    const day = approved.day;
    assert.equal(await store.editionStatus(day), "missing");
    await stage(approved);
    assert.equal(await store.editionStatus(day), "blocked");
    assert.equal(await store.startRound(games[0], { editionDay: day }), null);
    await publish(day);
    assert.equal(await store.editionStatus(day), "active");
    assert.deepEqual(await store.listEditionDates(), [day]);
    const published = await inventory();
    assert.ok(published && published.version > 0);
    assert.deepEqual([published.questions, published.revisions, published.slots], [28, 28, 28]);
    await expectBlocked(stale.day, /Stale or incomplete/);
    assert.equal((await publish(day)).meta.changes, 0);
    assert.deepEqual(await inventory(), published);
    await assert.rejects(db.prepare("UPDATE daily_editions SET review = '{}' WHERE day = ?").bind(day).run(),
      /Edition is final/);
    await assert.rejects(db.prepare("DELETE FROM daily_editions WHERE day = ?").bind(day).run(),
      /Revoke instead of deleting/);
    await assert.rejects(db.prepare("UPDATE daily_slots SET item_id = 'changed' WHERE slot = 'W02'").run(),
      /Slots are final/);
    await assert.rejects(db.prepare("DELETE FROM daily_slots WHERE slot = 'B06'").run(), /Slots are final/);
    await assert.rejects(db.prepare("UPDATE question_revisions SET prompt = 'edited'").run(),
      /Published content is final/);
    await assert.rejects(db.prepare("UPDATE questions SET difficulty = 'hard'").run(),
      /Published question is final/);
    assert.deepEqual(await inventory(), published);

    for (const [gameIndex, game] of games.entries()) {
      assert.equal(await store.countAvailable(game, {}), 0);
      assert.equal(await store.startRound(game), null);
      assert.equal(await store.startRound(game, { dailySeed: 123 }), null);
      let afterDailyQuestion: { id: string; revision: number } | undefined;
      for (let i = 1; i <= 7; i++) {
        const round = await store.startRound(game, { editionDay: day, afterDailyQuestion });
        assert.ok(round);
        assert.equal(round.question.prompt, "Synthetic " + "MBWL"[gameIndex] + "0" + i);
        assert.equal(round.question.revision, i);
        afterDailyQuestion = { id: round.question.questionId, revision: i };
      }
      assert.equal(await store.startRound(game, { editionDay: day, afterDailyQuestion }), null);
    }

    await db.prepare("UPDATE daily_editions SET revoked_at = ? WHERE day = ?").bind(Date.now(), day).run();
    await assert.rejects(db.prepare("UPDATE question_revisions SET invalidated_at = NULL").run(),
      /Published content is final/);
    assert.equal(await store.editionStatus(day), "blocked");
    assert.deepEqual(await store.listEditionDates(), []);
    assert.equal(await store.startRound(games[0], { editionDay: day }), null);
    assert.equal(await store.countAvailable(games[0], {}), 0);
    console.log("Daily edition atomicity, review, ordering and withdrawal passed on local D1.");
  } finally {
    await platform.dispose();
  }
}

testEditions().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
