import { PASS_ACCURACY, type PlayResult, type QuestionVersion, type ResultArt } from "./types";

export const SIZE_ERROR_LIMIT = 100 - PASS_ACCURACY;
export const sizeRule = `An estimate passes when its error is less than ${SIZE_ERROR_LIMIT}% of the reference value.`;

export function approvedResultArt(question: Pick<QuestionVersion, "answerConfig" | "gameSlug">): ResultArt | undefined {
  const { answerConfig, gameSlug } = question;
  if (answerConfig.type !== "title") return;
  const art = answerConfig.resultArt;
  if (gameSlug === "guess-the-book" && art === "rabbit-watch") return art;
  if (gameSlug === "guess-the-plant" && (art === "sunflower" || art === "tulip" || art === "fern")) return art;
}

export function canAdvanceAfter(result: PlayResult | null): boolean {
  return result?.outcome === "skipped" ||
    (result?.outcome === "within" && typeof result.answer === "number") ||
    (result?.outcome === "incorrect" && typeof result.guess === "boolean") ||
    (result?.accuracy ?? 0) > PASS_ACCURACY;
}

export function canRevealAndContinue(gameSlug: string): boolean {
  return gameSlug === "guess-the-movie" || gameSlug === "guess-the-book";
}

export function currentResult(result: PlayResult, gameSlug: string): PlayResult {
  if (canRevealAndContinue(gameSlug) && result.outcome === "revealed") {
    return { ...result, outcome: "skipped" };
  }
  if (typeof result.answer !== "number") return result;

  // Earlier revisions included a fixed acceptance interval after the derivation.
  const explanation = result.explanation.replace(
    /\s+This question accepts \d+(?:\.\d+)?[–-]\d+(?:\.\d+)? [\p{L}]+\.\s*$/u,
    "",
  );
  const refreshed = { ...result, explanation };
  delete refreshed.min;
  delete refreshed.max;
  return refreshed;
}
