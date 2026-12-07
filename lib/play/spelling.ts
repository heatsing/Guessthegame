import { createHash } from "node:crypto";

import type { PlaySpelling, PrivateRound, PublicChoice, PublicSpelling, QuestionVersion, SpellingProgress } from "./types";

export const MAX_SPELLING_LENGTH = 24;
export const MAX_SPELLING_DECOYS = 8;

type SpellingQuestion = Pick<QuestionVersion, "gameSlug" | "answerConfig">;

export function spellingIssue(question: SpellingQuestion): string | undefined {
  const { answerConfig, gameSlug } = question;
  if (answerConfig.type !== "title" || answerConfig.spelling === undefined) return;
  if (gameSlug !== "guess-the-word") return "spelling is only available for Guess the Word.";
  const word = answerConfig.answer.trim();
  if (!/^[a-z]+$/i.test(word) || word.length > MAX_SPELLING_LENGTH) {
    return `spelling requires a word of up to ${MAX_SPELLING_LENGTH} English letters.`;
  }
  const decoys = answerConfig.spelling?.decoys;
  if (!Array.isArray(decoys) || decoys.length < 1 || decoys.length > MAX_SPELLING_DECOYS ||
      !decoys.every((letter) => typeof letter === "string" && /^[a-z]$/i.test(letter))) {
    return `spelling requires 1–${MAX_SPELLING_DECOYS} single-letter decoys.`;
  }
}

function boardFor(round: PrivateRound) {
  const { question } = round;
  const { answerConfig } = question;
  if (answerConfig.type !== "title" || !answerConfig.spelling || spellingIssue(question)) return;
  const word = answerConfig.answer.trim().toUpperCase();
  // Hash alphabetically indexed tiles, so an ID gives no clue to a letter's
  // place in the solution or whether the editor supplied it as a decoy.
  const letters = [...word, ...answerConfig.spelling.decoys.map((value) => value.toUpperCase())].sort();
  const tiles = letters.map((label, index): PublicChoice => ({
    id: createHash("sha256").update(JSON.stringify(["spell", round.id, question.revision, index, label]))
      .digest("hex").slice(0, 24),
    label,
  })).sort((left, right) => left.id.localeCompare(right.id));
  const progress = round.spellingProgress ?? { accepted: [], rejected: [] };
  return { word, tiles, progress };
}

function publicBoard(tiles: PublicChoice[], length: number, progress: SpellingProgress): PublicSpelling {
  return { tiles, length, accepted: progress.accepted, mistakes: progress.rejected.length };
}

export function publicSpelling(round: PrivateRound): PublicSpelling | undefined {
  const board = boardFor(round);
  return board && publicBoard(board.tiles, board.word.length, board.progress);
}

type TileSubmission =
  | { status: "invalid"; message: string }
  | (PlaySpelling & { progress?: SpellingProgress; completedWord?: string });

export function submitTile(round: PrivateRound, tileId: string, position: number): TileSubmission {
  const board = boardFor(round);
  const tile = board?.tiles.find(({ id }) => id === tileId);
  if (!board || !tile) return { status: "invalid", message: "Choose a tile from this word." };

  const { tiles, word, progress } = board;
  const rejection = `${position}:${tileId}`;
  if (position >= word.length || position !== progress.accepted.length || progress.accepted.includes(tileId) ||
      progress.rejected.includes(rejection)) {
    return { status: "spelling", outcome: "duplicate", spelling: publicBoard(tiles, word.length, progress) };
  }

  if (tile.label !== word[position]) {
    const next = { ...progress, rejected: [...progress.rejected, rejection] };
    return { status: "spelling", outcome: "rejected", spelling: publicBoard(tiles, word.length, next), progress: next };
  }

  const next = { ...progress, accepted: [...progress.accepted, tileId] };
  return {
    status: "spelling",
    outcome: "accepted",
    spelling: publicBoard(tiles, word.length, next),
    progress: next,
    ...(next.accepted.length === word.length ? { completedWord: word.toLowerCase() } : {}),
  };
}
