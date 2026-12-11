import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mock } from "node:test";

import { getPlatformProxy } from "wrangler";

import { dailyDate, dailyOrderSeed } from "../lib/daily";
import { QuestionStore } from "../lib/play/store";
import { handleRoundAction, loadNextRound, toPublicRound, type RoundAction } from "../lib/play/service";
import type { PlayResult, PublicChoice } from "../lib/play/types";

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
    await applyMigration("0004_round_interactions.sql");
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
    const wordGame = "guess-the-word";
    for (const [slug, answerConfig] of [
      [bookGame, { type: "title", answer: "Alice's Adventures in Wonderland", aliases: [], resultArt: "rabbit-watch" }],
      [logicGame, { type: "boolean", answer: false }],
      [wordGame, { type: "title", answer: "letter", aliases: [], spelling: { decoys: ["j", "z"] } }],
    ] as const) {
      await db.batch([
        db.prepare(`
          INSERT INTO questions (id, game_slug, question_key, status, published_revision, updated_at)
          VALUES (?, ?, 'feedback', 'published', 1, 1)
        `).bind(slug, slug),
        db.prepare(`
          INSERT INTO question_revisions (question_id, revision, prompt, hints_json, answer_config_json, explanation, sources_json, created_at)
          VALUES (?, 1, 'Feedback clue', ?, ?, 'Answer explained', '[]', 1)
        `).bind(slug, JSON.stringify(slug === logicGame ? ["Check the stated condition."] : []), JSON.stringify(answerConfig)),
      ]);
    }

    const bookRound = await store.startRound(bookGame);
    assert.ok(bookRound);
    assert.equal("art" in toPublicRound(bookRound), false);
    assert.equal("resultArt" in toPublicRound(bookRound), false);
    const bookIdentity = { roundId: bookRound.id, revision: 1, sessionId: "book-feedback" };
    const skippedBook = await handleRoundAction(store, bookGame, { ...bookIdentity, action: "reveal" });
    assert.equal("result" in skippedBook.body && skippedBook.body.result?.outcome, "skipped");
    assert.equal("result" in skippedBook.body && skippedBook.body.result?.art, undefined);
    assert.equal((await loadNextRound(store, bookGame, bookIdentity)).status, 200);
    const [bookStats] = await store.getStatistics(bookGame);
    assert.equal(bookStats.skipped, 1);
    assert.equal(bookStats.independentCorrect, 0);
    const solvedBookRound = await store.startRound(bookGame);
    assert.ok(solvedBookRound);
    const solvedBook = await handleRoundAction(store, bookGame, {
      ...bookIdentity, roundId: solvedBookRound.id, action: "check", guess: "Alice's Adventures in Wonderland",
    });
    assert.equal("result" in solvedBook.body && solvedBook.body.result?.art, "rabbit-watch");

    const logicRound = await store.startRound(logicGame);
    assert.ok(logicRound);
    const logicIdentity = { roundId: logicRound.id, revision: 1, sessionId: "logic-feedback" };
    const logicChoices = toPublicRound(logicRound).choices;
    assert.deepEqual(logicChoices?.map(({ label }) => label), ["Yes", "No"]);
    assert.ok(logicChoices);
    const wrongLogic = { ...logicIdentity, action: "check" as const, choiceId: logicChoices[0].id };
    const firstChoices = await Promise.all([
      handleRoundAction(store, logicGame, wrongLogic),
      handleRoundAction(store, logicGame, wrongLogic),
    ]);
    assert.ok(firstChoices.every(({ status, body }) => status === 200 && "accuracy" in body && body.accuracy === 0 && !("result" in body)));
    assert.equal(firstChoices.filter(({ body }) => "newMistake" in body && body.newMistake).length, 1);
    assert.equal((await store.getRound(logicGame, logicRound.id))?.firstBooleanGuess, true);
    assert.equal((await loadNextRound(store, logicGame, logicIdentity)).status, 409);
    const secondChoice = await handleRoundAction(store, logicGame, { ...logicIdentity, action: "check", guess: false });
    assert.equal("result" in secondChoice.body && secondChoice.body.result?.outcome, "assisted");
    assert.equal("result" in secondChoice.body && secondChoice.body.result?.accuracy, 90);
    assert.equal("result" in secondChoice.body && secondChoice.body.result?.firstGuess, true);
    assert.deepEqual(await handleRoundAction(store, logicGame, wrongLogic), secondChoice);
    assert.equal((await loadNextRound(store, logicGame, logicIdentity)).status, 200);
    const immediateLogic = await store.startRound(logicGame);
    assert.ok(immediateLogic);
    const immediate = await handleRoundAction(store, logicGame, {
      ...logicIdentity, roundId: immediateLogic.id, action: "check", guess: false,
    });
    assert.equal("result" in immediate.body && immediate.body.result?.accuracy, 100);
    assert.equal("result" in immediate.body && immediate.body.result?.firstGuess, false);
    assert.equal((await store.getRound(logicGame, immediateLogic.id))?.firstBooleanGuess, false);

    const hintedLogic = await store.startRound(logicGame);
    assert.ok(hintedLogic);
    const hintedLogicIdentity = { ...logicIdentity, roundId: hintedLogic.id };
    const earnedHint = await handleRoundAction(store, logicGame, { ...hintedLogicIdentity, action: "hint", hintCount: 0 });
    assert.equal("hint" in earnedHint.body && earnedHint.body.hint, "Check the stated condition.");
    const hinted = await handleRoundAction(store, logicGame, { ...hintedLogicIdentity, action: "check", guess: false });
    assert.equal("result" in hinted.body && hinted.body.result?.outcome, "assisted");
    assert.equal("result" in hinted.body && hinted.body.result?.accuracy, 90);
    assert.equal("result" in hinted.body && hinted.body.result?.firstGuess, false);

    const wordRound = await store.startRound(wordGame);
    assert.ok(wordRound);
    const wordIdentity = { roundId: wordRound.id, revision: 1, sessionId: "word-tiles" };
    const board = toPublicRound(wordRound).spelling;
    assert.ok(board);
    assert.equal(board.length, 6);
    assert.deepEqual(board.accepted, []);
    assert.equal(board.mistakes, 0);
    assert.deepEqual(board.tiles.map(({ label }) => label).sort(), ["E", "E", "J", "L", "R", "T", "T", "Z"]);
    assert.ok(board.tiles.every((tile) => Object.keys(tile).sort().join(",") === "id,label"));
    assert.equal(new Set(board.tiles.map(({ id }) => id)).size, 8);
    const wrongTile = board.tiles.find(({ label }) => label === "J");
    assert.ok(wrongTile);
    const wrongPlacement = { ...wordIdentity, action: "check" as const, tileId: wrongTile.id, position: 0 };
    const placements = await Promise.all([
      handleRoundAction(store, wordGame, wrongPlacement),
      handleRoundAction(store, wordGame, wrongPlacement),
    ]);
    assert.deepEqual(placements.map(({ body }) => "outcome" in body && body.outcome).sort(), ["duplicate", "rejected"]);
    assert.ok(placements.every(({ body }) => "spelling" in body && body.spelling?.mistakes === 1 &&
      !("progress" in body) && !("completedWord" in body) && !("result" in body)));
    const unknownTile = await handleRoundAction(store, wordGame, { ...wrongPlacement, tileId: logicChoices[0].id });
    assert.equal(unknownTile.status, 422);

    const usedTiles = new Set<string>();
    for (const [position, letter] of Array.from("LETTER").entries()) {
      const tile: PublicChoice | undefined = board.tiles.find(({ id, label }) => label === letter && !usedTiles.has(id));
      assert.ok(tile);
      usedTiles.add(tile.id);
      const correctPlacement: RoundAction = { ...wordIdentity, action: "check", tileId: tile.id, position };
      const placed = await handleRoundAction(store, wordGame, correctPlacement);
      if (position === board.length - 1) {
        assert.equal("result" in placed.body && placed.body.result?.answer, "letter");
        assert.equal("result" in placed.body && placed.body.result?.outcome, "assisted");
        assert.equal("result" in placed.body && placed.body.result?.accuracy, 90);
        assert.deepEqual("spelling" in placed.body && placed.body.spelling?.accepted, [...usedTiles]);
        assert.equal("spelling" in placed.body && placed.body.spelling?.mistakes, 1);
        assert.deepEqual(await handleRoundAction(store, wordGame, correctPlacement), placed);
      } else {
        assert.equal("outcome" in placed.body && placed.body.outcome, "accepted");
        const resumed = await handleRoundAction(store, wordGame, { ...wordIdentity, action: "resume" });
        assert.deepEqual("round" in resumed.body && resumed.body.round?.spelling?.accepted, [...usedTiles]);
      }
    }
    const typedWord = await store.startRound(wordGame);
    assert.ok(typedWord);
    const typedWordIdentity = { ...wordIdentity, roundId: typedWord.id };
    const typedWrongTile = toPublicRound(typedWord).spelling?.tiles.find(({ label }) => label === "J");
    assert.ok(typedWrongTile);
    const typedWordError = await handleRoundAction(store, wordGame, {
      ...typedWordIdentity, action: "check", tileId: typedWrongTile.id, position: 0,
    });
    assert.equal("outcome" in typedWordError.body && typedWordError.body.outcome, "rejected");
    const typedCorrect = await handleRoundAction(store, wordGame, {
      ...typedWordIdentity, action: "check", guess: "letter",
    });
    assert.equal("result" in typedCorrect.body && typedCorrect.body.result?.outcome, "assisted");
    assert.equal("result" in typedCorrect.body && typedCorrect.body.result?.accuracy, 90);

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
      `).bind(JSON.stringify({
        type: "number", target: 5, unit: "cm", min: 4, max: 6, distractors: [1, 10, 12],
        slider: { min: 0, max: 12, step: 1 }, tolerancePercent: 50,
      })),
    ]);
    let now = availableAt - 1;
    const clock = mock.method(Date, "now", () => now);
    try {
      assert.equal(await store.startRound(scheduledGame), null);
      assert.equal(await store.countAvailable(scheduledGame, { topic: "scheduled" }), 0);
      assert.deepEqual(await store.listTopics(scheduledGame), []);

      now = availableAt;
      const opened = await store.startRound(scheduledGame, { topic: "scheduled" });
      assert.ok(opened);
      assert.equal(opened.question.questionId, "scheduled");
      assert.equal(await store.countAvailable(scheduledGame, { topic: "scheduled" }), 1);
      assert.equal(await store.countAvailable(scheduledGame, { topic: "unavailable" }), 0);
      assert.deepEqual(toPublicRound(opened).slider, { min: 0, max: 12, step: 1 });
      assert.equal("tolerancePercent" in toPublicRound(opened), false);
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
      assert.equal("result" in settledChoice.body && settledChoice.body.result?.tolerancePercent, 50);
      assert.deepEqual(await handleRoundAction(store, scheduledGame, {
        ...numberIdentity, action: "check", guess: "99",
      }), settledChoice);

      now = availableAt + 1;
      const toleranceRound = await store.startRound(scheduledGame);
      assert.ok(toleranceRound);
      const toleranceIdentity = { ...numberIdentity, roundId: toleranceRound.id };
      const withinTolerance = await handleRoundAction(store, scheduledGame, {
        ...toleranceIdentity, action: "check", guess: 3,
      });
      assert.equal("result" in withinTolerance.body && withinTolerance.body.result?.accuracy, 60);
      assert.equal((await loadNextRound(store, scheduledGame, toleranceIdentity)).status, 200);
    } finally {
      clock.mock.restore();
    }

    // Each game has more candidates than slots. History supplied by
    // the browser must neither change the order nor unlock an eighth.
    const day = dailyDate();
    const dailySeed = dailyOrderSeed(day);
    for (const slug of [game, bookGame, wordGame, logicGame]) {
      await db.prepare("INSERT INTO topics VALUES (?, 'bounded', 'Bounded')").bind(slug).run();
      for (let i = 0; i < 9; i++) {
        const id = slug + "-fixture-" + i;
        await db.batch([
          db.prepare(`INSERT INTO questions (id, game_slug, question_key, topic_slug, status, published_revision, updated_at)
            VALUES (?, ?, ?, 'bounded', 'published', 1, 1)`).bind(id, slug, id),
          db.prepare(`INSERT INTO question_revisions (question_id, revision, prompt, hints_json, answer_config_json, explanation, sources_json, created_at)
            VALUES (?, 1, 'Fixture', '[]', ?, 'Test', '[]', 1)`).bind(id, JSON.stringify(
              slug === logicGame ? { type: "boolean", answer: true } : { type: "title", answer: id, aliases: [] },
            )),
        ]);
      }
      const opts = { topic: "bounded", dailySeed, sessionId: session };
      const one = await store.startRound(slug, opts);
      assert.ok(one);
      const firstId = one.question.questionId;
      assert.equal((await store.startRound(slug, { ...opts, recentQuestionIds: [firstId] }))?.question.questionId, firstId);
      assert.equal(await store.startRound(slug, { ...opts, afterDailyQuestion: { id: firstId, revision: 2 } }), null);
      const seen = new Set<string>();
      let current = one;
      for (let i = 1; i <= 7; i++) {
        const id = current.question.questionId;
        seen.add(id);
        const req = { roundId: current.id, sessionId: session };
        const graded = await handleRoundAction(store, slug, {
          ...req, action: "check", revision: 1, guess: slug === logicGame ? true : id,
        });
        assert.equal(graded.status, 200);
        const response = await loadNextRound(store, slug, { ...req, daily: day, topic: "bounded", recentQuestionIds: [] });
        if (i === 7) {
          assert.equal(response.status, 404);
          break;
        }
        assert.ok("round" in response.body && response.body.round);
        const nextRound = await store.getRound(slug, response.body.round.id);
        assert.ok(nextRound);
        current = nextRound;
      }
      assert.equal(seen.size, 7);
      await db.prepare("UPDATE game_rounds SET created_at = created_at - 86400000 WHERE id = ?").bind(one.id).run();
      assert.equal((await loadNextRound(store, slug, {
        sessionId: session, roundId: one.id, daily: day, topic: "bounded",
      })).status, 410);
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
