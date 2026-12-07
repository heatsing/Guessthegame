import assert from "node:assert/strict";

import { preflightQuestions } from "../lib/play/editorial-import";

const header = "game_slug,question_key,topic_slug,topic_name,difficulty,prompt,hints,answer_config,explanation,sources";
const quoted = (value: unknown) => `"${String(value).replaceAll('"', '""')}"`;
const row = (
  game: string,
  key: string,
  answer: unknown,
  explanation = "An explanation.",
  clue = 'A "quoted", two-line clue.\nWhat is the answer?',
) => [game, key, "sample-topic", "Sample Topic", "easy", clue, '["A clue."]', JSON.stringify(answer), explanation, "[]"]
  .map(quoted)
  .join(",");
const csv = (...rows: string[]) => `\uFEFF${[header, ...rows].join("\r\n")}\r\n`;

const bookAnswer = { type: "title", answer: "The Hobbit", aliases: [] };
const initial = row("guess-the-book", "homebody-quest", bookAnswer);
const duplicate = preflightQuestions(csv(initial, initial));
assert.equal(duplicate.questions.length, 1);
assert.equal(duplicate.duplicates.length, 1);
assert.deepEqual(duplicate.errors, []);
assert.equal(duplicate.questions[0].prompt, 'A "quoted", two-line clue.\nWhat is the answer?');

const errors = preflightQuestions(csv(
  row("guess-the-size", "reversed", { type: "number", target: 15, min: 14, max: 10, unit: "mm" }, ""),
  row("guess-the-book", "normalized-title", { type: "title", answer: "The Hobbit", aliases: ["THE  HOBBIT"] }),
  row("guess-the-book", "no-answer", { type: "title", aliases: [] }),
)).errors.join("\n");
assert.match(errors, /numeric range is reversed/);
assert.match(errors, /numeric reference value is outside the accepted range/);
assert.match(errors, /explanation must contain/);
assert.match(errors, /aliases repeat a normalized title/);
assert.match(errors, /must contain a valid answer/);

const conflicts = preflightQuestions(csv(
  initial,
  row("guess-the-book", "same-alias", { type: "title", answer: "Another Book", aliases: ["the hobbit"] }),
));
assert.match(conflicts.errors.join("\n"), /conflicts with the answer on line 2/);

const falseAnswer = preflightQuestions(csv(row("yes-or-no", "no-is-valid", { type: "boolean", answer: false })));
assert.deepEqual(falseAnswer.errors, []);
assert.deepEqual(falseAnswer.questions[0].answerConfig, { type: "boolean", answer: false });

const bookChoices = { ...bookAnswer, distractors: ["Emma", "Dune"] };
const sizeChoices = { type: "number", target: 12, min: 10, max: 14, unit: "mm", distractors: [9.6, 14.4, 25] };
const reviewed = preflightQuestions(csv(
  row("guess-the-book", "reviewed-book", bookChoices),
  row("guess-the-size", "reviewed-size", sizeChoices),
));
assert.deepEqual(reviewed.errors, []);
assert.deepEqual(reviewed.questions.map(({ answerConfig }) => answerConfig), [bookChoices, sizeChoices]);

const choiceErrors = preflightQuestions(csv(
  row("guess-the-book", "choice-count", { ...bookChoices, distractors: ["Dune"] }),
  row("guess-the-book", "repeated-choice", { ...bookChoices, distractors: ["Dune", " DUNE ", "Emma"] }),
  row("guess-the-book", "accepted-alias", { ...bookChoices, aliases: ["Hobbit"], distractors: ["Hobbit", "Dune", "Emma"] }),
  row("guess-the-book", "accepted-typo", { ...bookChoices, distractors: ["The Hobbitt", "Dune", "Emma"] }),
  row("guess-the-size", "accepted-number", { ...sizeChoices, distractors: [6, 14, 25] }),
  row("guess-the-size", "repeated-number", { ...sizeChoices, distractors: [6, 6, 25] }),
  row("yes-or-no", "boolean-authored-choices", { type: "boolean", answer: false, distractors: [true] }),
  row("guess-the-book", "too-many-choices", { ...bookChoices, distractors: ["Dune", "Emma", "Dracula", "Shogun"] }),
));
assert.equal(choiceErrors.questions.length, 0);
assert.equal(choiceErrors.errors.length, 8);
assert.match(choiceErrors.errors[0], /two or three distractors/);
assert.match(choiceErrors.errors[1], /must be distinct/);
for (const error of choiceErrors.errors.slice(2, 5)) assert.match(error, /receive a retry/);
assert.match(choiceErrors.errors[5], /must be distinct/);
assert.match(choiceErrors.errors[7], /two or three distractors/);

console.log("question CSV preflight tests passed");
