import { dailyDate, dailyOrderSeed, dailyRoundLimit, isDailyClueGame } from "../daily";
import { gradeChoice, publicChoices } from "./choices";
import { gradeAnswer, revealTitle, withResultAccuracy } from "./grading";
import { canAdvanceAfter } from "./result";
import { sliderIssue } from "./slider";
import { publicSpelling, submitTile } from "./spelling";
import { getQuestionStore, type QuestionStore } from "./store";
import { PASS_ACCURACY, type PlayGame, type PlayResult, type PlaySpelling, type PrivateRound, type PublicRound } from "./types";

export function toPublicRound(round: PrivateRound): PublicRound {
  const { question } = round;
  const choices = publicChoices(round);
  const spelling = publicSpelling(round);
  const slider = question.answerConfig.type === "number" && !sliderIssue(question)
    ? question.answerConfig.slider : undefined;
  return {
    id: round.id,
    questionId: question.questionId,
    revision: question.revision,
    prompt: question.prompt,
    answerType: question.answerConfig.type,
    ...(question.answerConfig.type === "number" ? { unit: question.answerConfig.unit } : {}),
    ...(choices ? { choices } : {}),
    ...(spelling ? { spelling } : {}),
    ...(slider ? { slider: { min: slider.min, max: slider.max, step: slider.step } } : {}),
  };
}

export async function loadPuzzlePreview(gameSlug: "yes-or-no" | "guess-the-movie"): Promise<PublicRound | null> {
  try {
    const store = await getQuestionStore();
    const round = await store.startRound(gameSlug);
    if (!round) return null;
    const { id, question } = round;
    return { id, questionId: question.questionId, revision: question.revision, prompt: question.prompt, answerType: question.answerConfig.type };
  } catch (error) {
    console.error("Could not load homepage puzzle", gameSlug, error);
    return null;
  }
}

export async function loadGame(game: PlayGame, selection: { topic?: string; difficulty?: string }, daily?: string) {
  const unavailable = { round: null, topics: [], dailyCount: 0, edition: null };
  try {
    const store = await getQuestionStore();
    if (daily && isDailyClueGame(game.slug)) {
      const status = await store.editionStatus(daily);
      if (status === "active") {
        const round = await store.startRound(game.slug, { editionDay: daily });
        if (!round) return unavailable;
        return { round: toPublicRound(round), topics: [], dailyCount: dailyRoundLimit, edition: daily };
      }
      if (status === "blocked" || daily !== dailyDate()) return unavailable;
    }
    const [round, topics, available] = await Promise.all([
      store.startRound(game.slug, { ...selection, dailySeed: daily ? dailyOrderSeed(daily) : undefined }),
      store.listTopics(game.slug),
      daily ? store.countAvailable(game.slug, selection) : Promise.resolve(0),
    ]);
    return { round: round && toPublicRound(round), topics, dailyCount: Math.min(dailyRoundLimit, available), edition: null };
  } catch (error) {
    console.error("Could not load first question", game.slug, error);
    return unavailable;
  }
}

type RoundRequest = { roundId: string; sessionId: string };
type RevisionRequest = RoundRequest & { revision: number };
type CheckRequest = RevisionRequest & { action: "check" } & (
  { guess: string | number | boolean; choiceId?: never; tileId?: never; position?: never } |
  { choiceId: string; guess?: never; tileId?: never; position?: never } |
  { tileId: string; position: number; guess?: never; choiceId?: never }
);

export type RoundAction =
  | (RoundRequest & { action: "resume" })
  | (RevisionRequest & { action: "hint"; hintCount: number })
  | CheckRequest
  | (RevisionRequest & { action: "reveal" });

const expired = {
  code: "expired",
  message: "This question is no longer available. Choose Start over to play again.",
};

function gradeCheck(round: PrivateRound, request: CheckRequest) {
  return request.choiceId === undefined
    ? gradeAnswer(round.question, request.guess, round.hintCount)
    : gradeChoice(round, request.choiceId);
}

function withSpellingAssistance(round: PrivateRound, result: PlayResult): PlayResult {
  if (round.question.gameSlug !== "guess-the-word" || !round.spellingProgress?.rejected.length ||
      (result.outcome !== "correct" && result.outcome !== "assisted")) return result;

  return { ...result, outcome: "assisted", accuracy: Math.min(result.accuracy ?? 90, 90) };
}

export async function loadNextRound(
  store: QuestionStore,
  gameSlug: string,
  { roundId, sessionId, daily, ...selection }: RoundRequest & NonNullable<Parameters<QuestionStore["startRound"]>[1]> & { daily?: string },
) {
  const editionStatus = daily && isDailyClueGame(gameSlug) ? await store.editionStatus(daily) : "missing";
  if (editionStatus === "blocked" || (daily && daily !== dailyDate(new Date(), gameSlug) && editionStatus !== "active")) {
    return { status: 410, body: { code: "expired", message: "This daily set has ended. Refresh for today’s questions." } };
  }
  const previous = await store.getRound(gameSlug, roundId);
  if (!previous || previous.sessionId !== sessionId) return { status: 410, body: expired };
  if (daily && editionStatus === "active" && !previous.question.questionId.startsWith("edition:")) {
    return { status: 410, body: expired };
  }

  if (daily && editionStatus !== "active" && isDailyClueGame(gameSlug) && dailyDate(new Date(previous.createdAt), gameSlug) !== daily) {
    return { status: 410, body: expired };
  }

  const result = previous.result && withResultAccuracy(previous.question, previous.result);
  if (!canAdvanceAfter(result)) {
    const message = previous.question.answerConfig.type === "number"
      ? "Make an estimate within this question's tolerance to continue."
      : `Score more than ${PASS_ACCURACY}% to unlock the next question.`;
    return { status: 409, body: { message } };
  }

  const recentQuestionIds = [previous.question.questionId, ...(selection.recentQuestionIds ?? [])];
  const next = await store.startRound(gameSlug, {
    ...selection, recentQuestionIds, sessionId, dailySeed: daily ? dailyOrderSeed(daily) : undefined,
    editionDay: editionStatus === "active" ? daily : undefined,
    afterDailyQuestion: daily ? { id: previous.question.questionId, revision: previous.question.revision } : undefined,
  });
  return next
    ? { status: 200, body: { round: toPublicRound(next) } }
    : { status: 404, body: { message: "No questions are available for this selection." } };
}

export async function handleRoundAction(store: QuestionStore, gameSlug: string, request: RoundAction) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const round = await store.getRound(gameSlug, request.roundId);
    if (!round || (round.sessionId !== null && round.sessionId !== request.sessionId)) {
      return { status: 410, body: expired };
    }
    if (request.action !== "resume" && request.revision !== round.question.revision) {
      return { status: 410, body: expired };
    }

    const save = { sessionId: request.sessionId };
    const { question } = round;
    const result = round.result && withResultAccuracy(question, round.result);

    if (request.action === "resume") {
      if (!await store.saveRound(round, save)) continue;
      return {
        status: 200,
        body: {
          round: toPublicRound(round),
          hints: question.hints.slice(0, round.hintCount),
          hasMore: round.hintCount < question.hints.length,
          ...(result ? { result } : {}),
        },
      };
    }

    if (request.action === "hint") {
      if (result) return { status: 200, body: { hintCount: round.hintCount, hasMore: false, result } };
      const index = request.hintCount;
      if (index > round.hintCount) return { status: 409, body: { message: "Reload this question before asking for another hint." } };

      const hint = question.hints[index];
      const count = hint === undefined ? round.hintCount : index + 1;
      if (index === round.hintCount && hint !== undefined &&
          !await store.saveRound(round, { ...save, hintCount: count })) continue;
      return {
        status: 200,
        body: { hint, hintCount: count, hasMore: count < question.hints.length },
      };
    }

    if (result) {
      const spelling = request.action === "check" && request.tileId !== undefined ? publicSpelling(round) : undefined;
      return { status: 200, body: { status: "settled", result, ...(spelling ? { spelling } : {}) } };
    }

    if (request.action === "check" && request.tileId !== undefined) {
      const submission = submitTile(round, request.tileId, request.position);
      if (submission.status === "invalid") {
        return { status: 422, body: { code: "invalid", message: submission.message } };
      }
      const { status, outcome, spelling, progress, completedWord } = submission;
      if (completedWord !== undefined) {
        const wordGrade = gradeAnswer(question, completedWord, round.hintCount);
        if (wordGrade.status !== "settled") {
          return { status: 422, body: { code: "invalid", message: "This spelling question is unavailable." } };
        }
        const result = withSpellingAssistance(round, wordGrade.result);
        if (!await store.saveRound(round, { ...save, spellingProgress: progress, result })) continue;
        return { status: 200, body: { status: "settled", result, spelling } };
      }
      if (progress && !await store.saveRound(round, { ...save, spellingProgress: progress })) continue;
      return { status: 200, body: { status, outcome, spelling } satisfies PlaySpelling };
    }

    const grade = request.action === "check"
      ? gradeCheck(round, request)
      : revealTitle(question);
    if (grade.status === "invalid") {
      return { status: 422, body: { code: "invalid", message: grade.message } };
    }
    if (grade.status === "retry") {
      if (round.sessionId === null && !await store.saveRound(round, save)) continue;
      return { status: 200, body: grade };
    }
    if (typeof grade.result.guess === "boolean") {
      const firstGuess = round.firstBooleanGuess ?? grade.result.guess;
      if (grade.result.outcome === "incorrect") {
        const newMistake = round.firstBooleanGuess === undefined;
        if (newMistake && !await store.saveRound(round, { ...save, firstBooleanGuess: firstGuess })) continue;
        return { status: 200, body: { status: "retry", accuracy: 0, newMistake, message: "Check the conditions and try again." } };
      }
      const assisted = firstGuess !== grade.result.guess || round.hintCount > 0;
      const result = assisted
        ? { ...grade.result, firstGuess, outcome: "assisted" as const, accuracy: 90 }
        : { ...grade.result, firstGuess };
      if (!await store.saveRound(round, { ...save, firstBooleanGuess: firstGuess, result })) continue;
      return { status: 200, body: { status: "settled", result } };
    }
    const finalResult = withSpellingAssistance(round, grade.result);
    if (await store.saveRound(round, { ...save, result: finalResult })) {
      return { status: 200, body: { ...grade, result: finalResult } };
    }
  }
  return { status: 409, body: { message: "The question is still updating. Try again." } };
}
