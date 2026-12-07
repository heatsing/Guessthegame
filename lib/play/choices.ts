import { createHash } from "node:crypto";

import { gradeAnswer, normalizeTitle, type Grade, type GradeQuestion } from "./grading";
import type { PrivateRound, PublicChoice } from "./types";

export const CHOICE_ID_PATTERN = /^[a-f0-9]{24}$/;

type RoundChoice = PublicChoice & { guess: boolean | number | string };

export function distractorIssue(question: GradeQuestion): string | undefined {
  const { answerConfig } = question;
  if (answerConfig.type === "boolean" || answerConfig.distractors === undefined) return;

  const distractors = answerConfig.distractors;
  if (!Array.isArray(distractors) || distractors.length < 2 || distractors.length > 3) {
    return "provide two or three distractors when adding multiple choice.";
  }

  const keys = distractors.map((value) => typeof value === "string" ? normalizeTitle(value) : value);
  if (new Set(keys).size !== keys.length) return "distractors must be distinct.";
  if (distractors.some((value) => typeof value !== (answerConfig.type === "title" ? "string" : "number"))) {
    return "distractors must match the answer type.";
  }
  if (distractors.some((value) => gradeAnswer(question, value, 0).status !== "retry")) {
    return "every distractor must be valid input and receive a retry under the current scoring rules.";
  }
}

function roundChoices(round: PrivateRound): RoundChoice[] {
  const { question } = round;
  const { answerConfig } = question;

  function option(guess: RoundChoice["guess"], label: string): RoundChoice {
    const id = createHash("sha256")
      .update(JSON.stringify([round.id, question.revision, guess]))
      .digest("hex")
      .slice(0, 24);
    return { id, label, guess };
  }

  if (answerConfig.type === "boolean") return [option(true, "Yes"), option(false, "No")];
  const distractors = answerConfig.distractors;
  if (!distractors || distractorIssue(question)) return [];

  const choices = answerConfig.type === "number"
    ? [answerConfig.target, ...distractors].map((value) => option(value, `${value} ${answerConfig.unit}`))
    : [answerConfig.answer, ...distractors].map((value) => option(value, String(value)));
  // Order by a round-specific candidate hash. The answer's position in the
  // author data plays no part in its public order or id.
  return choices.sort((left, right) => left.id.localeCompare(right.id));
}

export function publicChoices(round: PrivateRound): PublicChoice[] | undefined {
  const choices = roundChoices(round);
  return choices.length ? choices.map(({ id, label }) => ({ id, label })) : undefined;
}

export function gradeChoice(round: PrivateRound, choiceId: string): Grade {
  const choice = roundChoices(round).find(({ id }) => id === choiceId);
  if (!choice) return { status: "invalid", message: "Choose one of the options shown for this question." };

  return gradeAnswer(round.question, choice.guess, round.hintCount);
}
