export type AnswerType = "title" | "number" | "boolean";

export const PASS_ACCURACY = 80;

export type PlayGame = {
  slug: string;
  name: string;
  answerType: AnswerType;
  title: string;
  description: string;
  rule: string;
};

export type Source = { label: string; url: string };

export const RESULT_ARTS = ["rabbit-watch", "sunflower", "tulip", "fern"] as const;
export type ResultArt = (typeof RESULT_ARTS)[number];

export type SizeSlider = { min: number; max: number; step: number };

export type AnswerConfig =
  | {
      type: "title";
      answer: string;
      aliases: string[];
      distractors?: string[];
      spelling?: { decoys: string[] };
      resultArt?: ResultArt;
    }
  | {
      type: "number";
      target: number;
      unit: string;
      min: number;
      max: number;
      distractors?: number[];
      slider?: SizeSlider;
      tolerancePercent?: number;
    }
  | { type: "boolean"; answer: boolean };

export type QuestionVersion = {
  questionId: string;
  gameSlug: string;
  revision: number;
  prompt: string;
  hints: string[];
  answerConfig: AnswerConfig;
  explanation: string;
  sources: Source[];
};

export type PublicChoice = { id: string; label: string };

export type PublicSpelling = {
  tiles: PublicChoice[];
  length: number;
  accepted: string[];
  mistakes: number;
};

export type PublicRound = {
  id: string;
  questionId: string;
  revision: number;
  prompt: string;
  answerType: AnswerType;
  unit?: string;
  choices?: PublicChoice[];
  spelling?: PublicSpelling;
  slider?: SizeSlider;
};

export type PlayResult = {
  outcome: "correct" | "assisted" | "revealed" | "skipped" | "within" | "low" | "high" | "incorrect";
  accuracy?: number;
  answer: string | number | boolean;
  guess?: string | number | boolean;
  unit?: string;
  min?: number;
  max?: number;
  art?: ResultArt;
  firstGuess?: boolean;
  tolerancePercent?: number;
  explanation: string;
  sources: Source[];
};

export type PlayRetry = { status: "retry"; accuracy: number; message?: string; newMistake?: boolean };

export type PlaySpelling = {
  status: "spelling";
  outcome: "accepted" | "rejected" | "duplicate";
  spelling: PublicSpelling;
};

export type SpellingProgress = {
  accepted: string[];
  rejected: string[];
};

export type PrivateRound = {
  id: string;
  question: QuestionVersion;
  version: number;
  hintCount: number;
  result: PlayResult | null;
  firstBooleanGuess?: boolean;
  spellingProgress?: SpellingProgress;
  sessionId: string | null;
  createdAt: number;
};
