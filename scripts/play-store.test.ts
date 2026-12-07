import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mock } from "node:test";

import { getPlatformProxy } from "wrangler";

import { QuestionStore } from "../lib/play/store";
import { handleRoundAction, loadNextRound, toPublicRound } from "../lib/play/service";
import type { PlayResult } from "../lib/play/types";

async function testStore() {
  const platform = await getPlatformProxy<CloudflareEnv>({
    persist: false,
    remoteBindings: false,
  });
  const db = platform.env.PLAY_DB;
  const store = new QuestionStore(db);
  const game = "guess-the-movie";
  const session = "store-test-session";

  async function applyMigration(filename: string) {
    const migration = await readFile(`migrations/play/${filename}`, "utf8");
    const statements = migration.split(/;\s*(?:\r?\n|$)/).map((sql) => sql.trim()).filter(Boolean);
    await db.batch(statements.map((sql) => db.prepare(sql)));
  }

  try {
    await applyMigration("0001_question_bank.sql");
    await applyMigration("0002_activated_rounds.sql");
    await db.prepare("INSERT INTO topics VALUES (?, 'test', 'Test')").bind(game).run();
    await db.prepare("INSERT INTO topics VALUES (?, 'empty', 'Empty')").bind(game).run();
    const fixtures = [
      { id: "alpha", status: "published", difficulty: "easy" },
      { id: "beta", status: "published", difficulty: "easy" },
      { id: "gamma", status: "published", difficulty: "hard" },
      { id: "draft", status: "draft", difficulty: "easy" },
      { id: "archived", status: "archived", difficulty: "easy" },
    ];
    for (const { id, status, difficulty } of fixtures) {
      await db.batch([
        db.prepare(`
          INSERT INTO questions (id, game_slug, question_key, topic_slug, difficulty, status, published_revision, updated_at)
          VALUES (?, ?, ?, 'test', ?, ?, ?, 1)
        `).bind(id, game, id, difficulty, status, status === "draft" ? null : 1),
        db.prepare(`
          INSERT INTO question_revisions (question_id, revision, prompt, hints_json, answer_config_json, explanation, sources_json, created_at)
          VALUES (?, 1, ?, '["First","Second"]', ?, 'Explanation', '[]', 1)
        `).bind(id, "Clue for " + id, JSON.stringify({ type: "title", answer: id, aliases: [] })),
      ]);
    }
    await applyMigration("0003_question_availability.sql");
    assert.deepEqual(await db.prepare("SELECT available_at FROM questions WHERE id = 'alpha'").first(), {
      available_at: null,
    });

    assert.deepEqual(await store.listTopics(game), [{ slug: "test", name: "Test" }]);
    assert.equal(await store.startRound(game, { topic: "empty" }), null);
    assert.equal(await store.startRound("guess-the-book"), null);
    const first = await store.startRound(game, { recentQuestionIds: ["alpha", "beta"] });
    assert.ok(first);
    assert.equal(first.question.questionId, "gamma");
    assert.equal(await store.getRound("guess-the-book", first.id), null);
    assert.deepEqual(await store.getStatistics(), []);

    const claims = await Promise.all([
      store.saveRound(first, { sessionId: session, hintCount: 1 }),
      store.saveRound(first, { sessionId: "competing-session", hintCount: 1 }),
    ]);
    assert.equal(claims.filter(Boolean).length, 1);
    const claimed = await store.getRound(game, first.id);
    assert.ok(claimed?.sessionId);
    const owner = claimed.sessionId;
    assert.equal(claimed.hintCount, 1);
    assert.equal(await store.saveRound(claimed, { sessionId: "wrong-session" }), false);

    const correct: PlayResult = { outcome: "assisted", answer: "gamma", guess: "gamma", explanation: "Solved", sources: [] };
    const reveal: PlayResult = { outcome: "revealed", answer: "gamma", explanation: "Revealed", sources: [] };
    const settlements = await Promise.all([
      store.saveRound(claimed, { sessionId: owner, result: correct }),
      store.saveRound(claimed, { sessionId: owner, result: reveal }),
    ]);
    assert.equal(settlements.filter(Boolean).length, 1);
    const settled = await store.getRound(game, first.id);
    assert.ok(settled);
    assert.deepEqual(settled.result, settlements[0] ? correct : reveal);
    await store.saveRound(settled, { sessionId: owner, hintCount: 2, result: correct });
    const preserved = await store.getRound(game, first.id);
    assert.deepEqual(preserved?.result, settled.result);
    assert.equal(preserved?.hintCount, 1);

    const next = await store.startRound(game, {
      recentQuestionIds: ["alpha", "beta", "gamma"],
      difficulty: "easy",
      sessionId: owner,
      prefetch: true,
    });
    assert.ok(next);
    assert.equal(next.question.questionId, "beta");
    let [stats] = await store.getStatistics(game);
    assert.equal(stats.roundsStarted, 1);
    assert.equal(stats.roundsSettled, 1);
    assert.equal(stats.sessionsFirstSettled, 1);
    assert.equal(stats.sessionsSecondStarted, 0);
    await store.saveRound(next, { sessionId: owner });
    [stats] = await store.getStatistics(game);
    assert.equal(stats.roundsStarted, 2);
    assert.equal(stats.sessionsSecondStarted, 1);

    await db.batch([
      db.prepare(`
        INSERT INTO question_revisions (question_id, revision, prompt, hints_json, answer_config_json, explanation, sources_json, created_at)
        SELECT question_id, 2, 'Edited beta', hints_json, answer_config_json, explanation, sources_json, 2
        FROM question_revisions WHERE question_id = 'beta'
      `),
      db.prepare("UPDATE questions SET revision = 2, published_revision = 2 WHERE id = 'beta'"),
    ]);
    assert.equal((await store.getRound(game, next.id))?.question.revision, 1);
    const edited = await store.startRound(game, { recentQuestionIds: ["alpha"], difficulty: "easy" });
    assert.equal(edited?.question.revision, 2);
    await db.prepare("UPDATE question_revisions SET invalidated_at = 1 WHERE question_id IN ('beta', 'gamma') AND revision = 1").run();
    assert.equal(await store.getRound(game, next.id), null);
    assert.equal(await store.saveRound(next, { sessionId: owner }), false);
    assert.deepEqual((await store.getRound(game, first.id))?.result, settled.result);

    const progression = await store.startRound(game, { recentQuestionIds: ["beta"], difficulty: "easy" });
    assert.ok(progression);
    const identity = { roundId: progression.id, revision: progression.question.revision, sessionId: "progression-test" };
    const miss = await handleRoundAction(store, game, { ...identity, action: "check", guess: "zzzzz" });
    assert.deepEqual(miss, { status: 200, body: { status: "retry", accuracy: 0 } });
    assert.equal((await loadNextRound(store, game, { ...identity, prefetch: true })).status, 409);
    const success = await handleRoundAction(store, game, {
      ...identity, action: "check", guess: progression.question.questionId,
    });
    assert.equal("result" in success.body && success.body.result?.accuracy, 100);
    const repeated = await handleRoundAction(store, game, { ...identity, action: "check", guess: "zzzzz" });
    assert.deepEqual(repeated, success);
    assert.equal((await loadNextRound(store, game, { ...identity, sessionId: "another-session" })).status, 410);
    assert.equal((await loadNextRound(store, game, { ...identity, prefetch: true })).status, 200);

    const bookGame = "guess-the-book";
    const logicGame = "yes-or-no";
    for (const [slug, answerConfig] of [
      [bookGame, { type: "title", answer: "Treasure Island", aliases: [] }],
      [logicGame, { type: "boolean", answer: false }],
    ] as const) {
      await db.batch([
        db.prepare(`
          INSERT INTO questions (id, game_slug, question_key, status, published_revision, updated_at)
          VALUES (?, ?, 'feedback', 'published', 1, 1)
        `).bind(slug, slug),
        db.prepare(`
          INSERT INTO question_revisions (question_id, revision, prompt, hints_json, answer_config_json, explanation, sources_json, created_at)
          VALUES (?, 1, 'Feedback clue', '[]', ?, 'Answer explained', '[]', 1)
        `).bind(slug, JSON.stringify(answerConfig)),
      ]);
    }

    const bookRound = await store.startRound(bookGame);
    assert.ok(bookRound);
    const bookIdentity = { roundId: bookRound.id, revision: 1, sessionId: "book-feedback" };
    const skippedBook = await handleRoundAction(store, bookGame, { ...bookIdentity, action: "reveal" });
    assert.equal("result" in skippedBook.body && skippedBook.body.result?.outcome, "skipped");
    assert.equal((await loadNextRound(store, bookGame, bookIdentity)).status, 200);
    const [bookStats] = await store.getStatistics(bookGame);
    assert.equal(bookStats.skipped, 1);
    assert.equal(bookStats.independentCorrect, 0);

    const logicRound = await store.startRound(logicGame);
    assert.ok(logicRound);
    const logicIdentity = { roundId: logicRound.id, revision: 1, sessionId: "logic-feedback" };
    const logicChoices = toPublicRound(logicRound).choices;
    assert.deepEqual(logicChoices?.map(({ label }) => label), ["Yes", "No"]);
    assert.ok(logicChoices);
    const firstChoice = await handleRoundAction(store, logicGame, { ...logicIdentity, action: "check", choiceId: logicChoices[0].id });
    assert.equal("result" in firstChoice.body && firstChoice.body.result?.outcome, "incorrect");
    assert.equal("result" in firstChoice.body && firstChoice.body.result?.explanation, "Answer explained");
    const secondChoice = await handleRoundAction(store, logicGame, { ...logicIdentity, action: "check", guess: false });
    assert.deepEqual(secondChoice, firstChoice);
    assert.equal((await loadNextRound(store, logicGame, logicIdentity)).status, 200);

    const scheduledGame = "guess-the-size";
    const availableAt = Date.UTC(2030, 0, 1);
    await db.batch([
      db.prepare("INSERT INTO topics VALUES (?, 'scheduled', 'Scheduled')").bind(scheduledGame),
      db.prepare(`
        INSERT INTO questions (id, game_slug, question_key, topic_slug, status, published_revision, updated_at, available_at)
        VALUES ('scheduled', ?, 'scheduled', 'scheduled', 'published', 1, 1, ?)
      `).bind(scheduledGame, availableAt),
      db.prepare(`
        INSERT INTO question_revisions (question_id, revision, prompt, hints_json, answer_config_json, explanation, sources_json, created_at)
        VALUES ('scheduled', 1, 'Scheduled clue', '[]', ?, 'Answer explained', '[]', 1)
      `).bind(JSON.stringify({ type: "number", target: 5, unit: "cm", min: 4, max: 6, distractors: [1, 10, 12] })),
    ]);
    let now = availableAt - 1;
    const clock = mock.method(Date, "now", () => now);
    try {
      assert.equal(await store.startRound(scheduledGame), null);
      assert.deepEqual(await store.listTopics(scheduledGame), []);

      now = availableAt;
      const opened = await store.startRound(scheduledGame, { topic: "scheduled" });
      assert.ok(opened);
      assert.equal(opened.question.questionId, "scheduled");
      assert.deepEqual(await store.listTopics(scheduledGame), [{ slug: "scheduled", name: "Scheduled" }]);

      await db.prepare("UPDATE questions SET available_at = ? WHERE id = 'scheduled'").bind(availableAt + 1).run();
      assert.equal(await store.startRound(scheduledGame), null);
      assert.deepEqual(await store.getRound(scheduledGame, opened.id), opened);

      const numberChoices = toPublicRound(opened).choices;
      assert.ok(numberChoices);
      assert.deepEqual(numberChoices.map(({ label }) => label).sort(), ["1 cm", "10 cm", "12 cm", "5 cm"]);
      const numberIdentity = { roundId: opened.id, revision: 1, sessionId: "size-choices" };
      const invalid = await handleRoundAction(store, scheduledGame, {
        ...numberIdentity, action: "check", choiceId: logicChoices[1].id,
      });
      assert.equal(invalid.status, 422);
      assert.deepEqual(await store.getRound(scheduledGame, opened.id), opened);
      const wrongChoice = numberChoices.find(({ label }) => label === "1 cm");
      const correctChoice = numberChoices.find(({ label }) => label === "5 cm");
      assert.ok(wrongChoice && correctChoice);
      const retry = await handleRoundAction(store, scheduledGame, {
        ...numberIdentity, action: "check", choiceId: wrongChoice.id,
      });
      assert.deepEqual(retry, { status: 200, body: { status: "retry", accuracy: 20, message: "Too low" } });
      const settledChoice = await handleRoundAction(store, scheduledGame, {
        ...numberIdentity, action: "check", choiceId: correctChoice.id,
      });
      assert.equal("result" in settledChoice.body && settledChoice.body.result?.accuracy, 100);
      assert.deepEqual(await handleRoundAction(store, scheduledGame, {
        ...numberIdentity, action: "check", guess: "99",
      }), settledChoice);
    } finally {
      clock.mock.restore();
    }

    console.log("D1 scheduled pool selection, concurrent settlements, activity statistics, and pinned revisions passed.");
  } finally {
    await platform.dispose();
  }
}

testStore().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
