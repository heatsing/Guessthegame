import { approvedResultArt, currentResult, SIZE_ERROR_LIMIT } from "./result";
import { requiredReleaseYear, titleIdentifierIssue, type TitleIdentifierIssue } from "./title-identifiers";
import { PASS_ACCURACY, type PlayResult, type PlayRetry, type QuestionVersion } from "./types";

export type Grade =
  | { status: "invalid"; message: string }
  | PlayRetry
  | { status: "settled"; result: PlayResult };

export type GradeQuestion = Pick<QuestionVersion, "answerConfig" | "explanation" | "gameSlug" | "sources"> & { prompt?: string };

export function normalizeTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/\s+/g, " ");
}

function decimalGuess(guess: unknown) {
  if (typeof guess === "string") {
    const input = guess.trim();
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) return null;
    guess = Number(input);
  }
  return typeof guess === "number" && Number.isFinite(guess) && guess >= 0 ? guess : null;
}

function percentage(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)) * 100) / 100;
}

function titleSimilarity(guess: string, answer: string): number {
  const left = Array.from(guess);
  const right = Array.from(answer);
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 0; i < left.length; i++) {
    let diagonal = row[0];
    row[0] = i + 1;
    for (let j = 0; j < right.length; j++) {
      const above = row[j + 1];
      const substitution = diagonal + Number(left[i] !== right[j]);
      row[j + 1] = Math.min(above + 1, row[j] + 1, substitution);
      diagonal = above;
    }
  }
  const length = Math.max(left.length, right.length);
  return (length - row[right.length]) / length * 100;
}

function titleAccuracy(
  guess: string,
  title: string,
  aliases: string[],
  gameSlug: string,
): { accuracy: number; message?: TitleIdentifierIssue } {
  const submitted = normalizeTitle(guess);
  const accepted = [title, ...aliases].map(normalizeTitle).filter(Boolean);
  const year = requiredReleaseYear(title);
  const yearIssue = year && year !== requiredReleaseYear(submitted)
    ? titleIdentifierIssue(submitted, normalizeTitle(title), gameSlug)
    : undefined;
  if (!yearIssue && accepted.includes(submitted)) return { accuracy: 100 };
  const candidates = accepted.map((answer) => {
    const score = percentage(titleSimilarity(submitted, answer));
    const message = yearIssue ?? titleIdentifierIssue(submitted, answer, gameSlug);
    return { score, message, accuracy: message ? Math.min(score, PASS_ACCURACY) : score };
  });
  return candidates.sort((a, b) => b.accuracy - a.accuracy || b.score - a.score)[0] ?? { accuracy: 0 };
}

function gradeMeasurement(guess: number, target: number, tolerancePercent?: number) {
  const configuredTolerance = typeof tolerancePercent === "number" && tolerancePercent > 0 && tolerancePercent <= 100
    ? tolerancePercent : undefined;
  const tolerance = configuredTolerance ?? SIZE_ERROR_LIMIT;
  const error = target === 0
    ? (guess === 0 ? 0 : Infinity)
    : Math.abs(guess - target) / target * 100;
  const atBoundary = error > 0 && Math.abs(error - tolerance) <= Number.EPSILON * 100;
  const cutoff = 100 - tolerance;
  const raw = 100 - error;
  const rounded = percentage(raw);
  const keepPrecision = rounded === cutoff || rounded === PASS_ACCURACY;
  const accuracy = atBoundary ? cutoff : keepPrecision ? Math.max(0, raw) : rounded;
  return { accuracy, within: !atBoundary && error < tolerance, tolerancePercent: configuredTolerance };
}

export function withResultAccuracy(question: QuestionVersion, result: PlayResult): PlayResult {
  result = currentResult(result, question.gameSlug);
  if (result.accuracy !== undefined || result.outcome === "revealed" || result.outcome === "skipped") return result;
  const { answerConfig } = question;
  const { guess } = result;
  if (answerConfig.type === "title" && typeof guess === "string") {
    const { accuracy } = titleAccuracy(guess, answerConfig.answer, answerConfig.aliases, question.gameSlug);
    return { ...result, accuracy };
  }
  if (answerConfig.type === "number" && typeof guess === "number") {
    return { ...result, accuracy: gradeMeasurement(guess, answerConfig.target, answerConfig.tolerancePercent).accuracy };
  }
  if (answerConfig.type === "boolean" && typeof guess === "boolean") {
    return { ...result, accuracy: guess === answerConfig.answer ? 100 : 0 };
  }
  return result;
}

export function gradeAnswer(
  question: GradeQuestion,
  guess: unknown,
  hintCount: number,
): Grade {
  const { answerConfig, explanation, sources } = question;
  const details = { explanation, sources };

  switch (answerConfig.type) {
    case "title": {
      if (typeof guess !== "string" || !normalizeTitle(guess)) {
        return { status: "invalid", message: "Enter an answer before checking." };
      }
      const { accuracy, message } = titleAccuracy(guess, answerConfig.answer, answerConfig.aliases, question.gameSlug);
      // A declared letter count is a constraint even when a longer or
      // shorter word would pass the ordinary similarity threshold.
      if (question.gameSlug === "guess-the-word" && accuracy < 100) {
        const count = question.prompt?.match(/^(?:US |UK )?[a-z]+,\s*(\d+) letters?\./i)?.[1];
        if (count && normalizeTitle(guess).match(/\p{L}/gu)?.length !== Number(count)) {
          return { status: "retry", accuracy: Math.min(accuracy, PASS_ACCURACY), message: "Check the letter count." };
        }
      }
      if (accuracy <= PASS_ACCURACY) return { status: "retry", accuracy, ...(message && { message }) };
      const art = approvedResultArt(question);
      return {
        status: "settled",
        result: {
          ...details, outcome: hintCount ? "assisted" : "correct", accuracy, answer: answerConfig.answer, guess,
          ...(art ? { art } : {}),
        },
      };
    }
    case "number": {
      const submitted = decimalGuess(guess);
      const { unit, target } = answerConfig;
      if (submitted === null) {
        return { status: "invalid", message: `Enter a non-negative number in ${unit}.` };
      }
      const { accuracy, within, tolerancePercent } = gradeMeasurement(submitted, target, answerConfig.tolerancePercent);
      if (!within) {
        return { status: "retry", accuracy, message: submitted < target ? "Too low" : "Too high" };
      }
      return {
        status: "settled",
        result: currentResult({
          ...details, outcome: "within", accuracy, answer: target, guess: submitted, unit,
          ...(tolerancePercent === undefined ? {} : { tolerancePercent }),
        }, question.gameSlug),
      };
    }
    case "boolean":
      if (typeof guess !== "boolean") {
        return { status: "invalid", message: "Choose Yes or No." };
      }
      const correct = guess === answerConfig.answer;
      return {
        status: "settled",
        result: { ...details, outcome: correct ? "correct" : "incorrect", accuracy: correct ? 100 : 0, answer: answerConfig.answer, guess },
      };
  }
}

export function revealTitle(question: QuestionVersion): Grade {
  const { answerConfig, explanation, sources } = question;
  if (answerConfig.type !== "title") {
    return { status: "invalid", message: "Submit an answer to see the explanation." };
  }
  return {
    status: "settled",
    result: currentResult({ outcome: "revealed", answer: answerConfig.answer, explanation, sources }, question.gameSlug),
  };
}
