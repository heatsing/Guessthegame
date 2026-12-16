import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";

import { checkColor, colorView } from "../lib/color/challenge";
import { COLOR_STAGES } from "../lib/color/model";
import { dailyRoundLimit } from "../lib/daily";
import { preflightQuestionRows, questionColumns, readCsv, type QuestionInput } from "../lib/play/editorial-import";
import { gradeAnswer, normalizeTitle } from "../lib/play/grading";

const games = new Map([
  ["M", "guess-the-movie"],
  ["B", "guess-the-book"],
  ["W", "guess-the-word"],
  ["L", "yes-or-no"],
]);
const slots = [...games.keys()].flatMap((prefix) =>
  Array.from({ length: dailyRoundLimit }, (_, index) => prefix + String(index + 1).padStart(2, "0")),
);

const hash = z.string().regex(/^[0-9a-f]{64}$/);
const timestamp = z.string().datetime({ offset: true }).refine((value) => Date.parse(value) <= Date.now());
const reviewSchema = z.object({
  date: z.string().date(),
  checkedAt: timestamp,
  status: z.literal("queued"),
  deduplication: z.literal("passed"),
  catalogVersion: z.number().int().nonnegative().safe(),
  colorHash: hash,
  rows: z.array(z.object({
    id: z.string().regex(/^[MBWL][0-9]+(?:-[A-Za-z0-9]+)*$/),
    slot: z.string().regex(/^[MBWL]0[1-7]$/),
    revision: z.number().int().safe().positive(),
    contentHash: hash,
    status: z.literal("passed"),
    checkedAt: timestamp,
  }).strict()).length(slots.length),
}).strict();

const required = [
  "id", "slot", "release_date", "revision", "review_status", "content_sha256", "key_clues", "why_it_matters",
  ...questionColumns.filter((column) => column !== "topic_slug" && column !== "topic_name"),
];
const allowed = new Set([...required, "reviewer", "approved_at", "approved_hash", "previous_slot_key"]);
const candidateStates = new Set(["pending_human_review", "pending_auto_review", "auto_passed", "approved"]);

function sha256(input: string) {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

// Match the private editor's sorted, compact UTF-8 JSON, including keys inside nested objects.
function contentHash(question: QuestionInput) {
  const value = {
    game_slug: question.gameSlug,
    question_key: question.questionKey,
    difficulty: question.difficulty,
    prompt: question.prompt,
    hints: question.hints,
    answer_config: question.answerConfig,
    explanation: question.explanation,
    sources: question.sources,
  };
  return sha256(JSON.stringify(value, (_, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map((key) => [key, item[key]]));
  }));
}

function checkClues(question: QuestionInput, row: Record<string, string>) {
  const { prompt, hints, explanation } = question;
  if (hints.length !== 2 || normalizeTitle(hints[0]) === normalizeTitle(hints[1])) {
    throw new Error(row.id + ": hints");
  }
  let clues: unknown;
  try {
    clues = JSON.parse(row.key_clues);
  } catch {
    throw new Error(row.id + ": key_clues");
  }
  if (!Array.isArray(clues) || !clues.length || !clues.every((clue) =>
    typeof clue === "string" && clue.trim() && prompt.includes(clue) && explanation.includes(clue))) {
    throw new Error(row.id + ": key_clues");
  }
  if (!row.why_it_matters || !explanation.includes(row.why_it_matters)) {
    throw new Error(row.id + ": why_it_matters");
  }
}

function checkGrading(question: QuestionInput, id: string) {
  const config = question.answerConfig;
  const error = new Error(id + ": answer_config");
  if (config.type === "number") throw error;
  if (config.type === "boolean") {
    const correct = gradeAnswer(question, config.answer, 0);
    const wrong = gradeAnswer(question, !config.answer, 0);
    if (correct.status !== "settled" || correct.result.outcome !== "correct" ||
        wrong.status !== "settled" || wrong.result.outcome !== "incorrect") throw error;
    return;
  }
  const letters = question.gameSlug === "guess-the-word"
    ? question.prompt.match(/^(?:US |UK )?[a-z]+,\s*(\d+) letters?\./i)?.[1] : undefined;
  for (const answer of [config.answer, ...config.aliases]) {
    if (letters && answer.match(/\p{L}/gu)?.length !== Number(letters)) throw error;
    const grade = gradeAnswer(question, answer, 0);
    if (grade.status !== "settled" || grade.result.outcome !== "correct" || grade.result.accuracy !== 100) {
      throw error;
    }
  }
}

function validateCsv(csv: string) {
  const [header, ...body] = readCsv(csv, false);
  if (!header || body.length !== slots.length || new Set(header.values).size !== header.values.length ||
      !required.every((key) => header.values.includes(key)) || header.values.some((key) => !allowed.has(key))) {
    throw new Error("CSV: columns or row count");
  }
  const records = body.map(({ values }) => {
    if (values.length !== header.values.length) throw new Error("CSV: row width");
    return Object.fromEntries(header.values.map((key, index) => [key, values[index]]));
  });
  const result = preflightQuestionRows([
    { line: 1, values: [...questionColumns] },
    ...records.map((record, index) => ({
      line: index + 2,
      values: questionColumns.map((key) => record[key] ?? ""),
    })),
  ], true);
  // The general importer's diagnostics can contain answers and keys. Do not forward them to release logs.
  if (result.errors.length || result.duplicates.length || result.questions.length !== slots.length) {
    throw new Error("CSV: question preflight");
  }
  return records.map((record, index) => {
    const question = result.questions[index];
    // Reject lossy normalization by the general importer before hashing the published values.
    for (const [key, value] of Object.entries({
      hints: question.hints, answer_config: question.answerConfig, sources: question.sources,
    })) {
      // Preflight has validated each JSON value but permits empty CSV fields for optional arrays.
      if (!record[key] || !isDeepStrictEqual(JSON.parse(record[key]), value)) {
        throw new Error("CSV: " + key);
      }
    }
    return { record, question };
  });
}

export function validateCandidates(csv: string) {
  const candidates = new Map(validateCsv(csv).map((entry) => [entry.record.slot, entry]));
  const date = z.string().date().parse(candidates.get("M01")?.record.release_date);
  const leaves = Array.from({ length: COLOR_STAGES }, (_, i) => colorView(date, i + 1).leaf);
  if (leaves.length !== 4 || new Set(leaves.map((leaf) => JSON.stringify(leaf))).size !== 4 ||
      !leaves.every((leaf, i) => checkColor(date, i + 1, leaf).score === 100)) {
    throw new Error("Invalid colorHash or stage score");
  }

  const ids = new Set<string>();
  const keys = new Set<string>();
  const prompts = new Set<string>();
  const titles = new Set<string>();
  const verified = slots.map((slot) => {
    const candidate = candidates.get(slot);
    if (!candidate) throw new Error(slot + ": slot");
    const { record, question } = candidate;
    const id = record.id;
    const revision = Number(record.revision);
    if (!/^[MBWL][0-9]+(?:-[A-Za-z0-9]+)*$/.test(id) || !id.startsWith(slot[0]) || ids.has(id) || games.get(slot[0]) !== question.gameSlug) {
      throw new Error(slot + ": id or game_slug");
    }
    if (record.release_date !== date || String(revision) !== record.revision ||
        !candidateStates.has(record.review_status) || !Number.isSafeInteger(revision) || revision < 1) {
      throw new Error(id + ": release_date, revision or review");
    }
    const digest = contentHash(question);
    if (record.content_sha256 !== digest) {
      throw new Error(id + ": content_sha256");
    }
    const prompt = normalizeTitle(question.prompt.normalize("NFKC")).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (!prompt || prompts.has(prompt) || keys.has(question.questionKey)) {
      throw new Error(id + ": prompt or question_key");
    }
    if (question.answerConfig.type === "title") {
      const title = question.gameSlug + "/" + normalizeTitle(question.answerConfig.answer);
      if (titles.has(title)) throw new Error(id + ": duplicate title");
      titles.add(title);
    }
    checkClues(question, record);
    checkGrading(question, id);
    ids.add(id);
    keys.add(question.questionKey);
    prompts.add(prompt);
    return { id, slot, revision, contentHash: digest, question };
  });
  return { date, colorHash: sha256(JSON.stringify(leaves)), rows: verified };
}

export function validateEdition(csv: string, review: unknown) {
  const checked = reviewSchema.safeParse(review);
  if (!checked.success) throw new Error("Invalid automatic review");
  const { date, colorHash, catalogVersion, rows, checkedAt } = checked.data;
  const candidate = validateCandidates(csv);
  if (candidate.date !== date || candidate.colorHash !== colorHash) throw new Error("Invalid date or colorHash");
  const decisions = new Map(rows.map((row) => [row.slot, row]));
  for (const row of candidate.rows) {
    const decision = decisions.get(row.slot);
    if (!decision || decision.id !== row.id || decision.revision !== row.revision ||
        decision.contentHash !== row.contentHash || Date.parse(decision.checkedAt) > Date.parse(checkedAt)) {
      throw new Error(row.slot + ": mismatched review");
    }
  }
  return { ...candidate, catalogVersion };
}
