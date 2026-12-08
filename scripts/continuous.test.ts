import assert from "node:assert/strict";
import { inspect, emptyExtras, prime, type Rule } from "../lib/continuous/engine";
import { challenge, passwordRules, passwordVariants } from "../lib/continuous/password";
import { wordRules, words } from "../lib/continuous/word";

const extras = { sparks: 7, banned: "q" };

function exercise(rules: Rule[], solution: string) {
  let visible = 1;
  while (visible < rules.length) {
    const state = inspect(rules, solution, visible, extras);
    assert.equal(state.next, visible + 1, rules[visible - 1].text);
    visible = state.next;
  }
  assert.equal(inspect(rules, solution, visible, extras).complete, true, solution);
  const broken = inspect(rules, "", visible, extras);
  assert.equal(broken.complete, false);
  assert.equal(broken.next, visible);
  assert.ok(broken.failed.includes(0));
  assert.equal(inspect(rules, solution, visible, extras).complete, true);
}

const factors: Record<number, string> = { 35: "V.VII", 24: "IV.VI", 27: "III.IX", 18: "II.IX" };
const variants = new Set<string>();
for (let i = 0; i < passwordVariants; i++) {
  const p = challenge(i);
  variants.add(JSON.stringify(p));
  const rules = passwordRules(i);
  assert.equal(rules.length, 35);
  const animal = p.animal[1];
  const reverse = [...animal].reverse().join("");
  const base = [
    "G!" + p.month[1],
    animal,
    factors[p.product],
    "2000",
    "[★]:3",
    p.ticket[1],
    reverse,
    "121",
    "#" + p.hex,
    "ee",
    "0+1=1",
    p.sign[1],
    "@",
    "73",
    p.sum - 23,
    "",
  ].join("-");
  const sample = base.padEnd(72, "b") + "G";
  assert.equal(sample.length, 73);
  exercise(rules, sample);
  for (const banned of ["q", "h", "z"]) {
    assert.ok(inspect(rules, sample, rules.length, { sparks: 7, banned }).complete);
  }
  assert.deepEqual(inspect(rules, sample, 35, emptyExtras).failed, [17, 20]);
  assert.ok(inspect(rules, sample.replace("2000", "2004"), 35, extras).failed.includes(4));
  assert.equal(inspect(rules, "Rolo5!", 1, emptyExtras).next, 2);
  assert.equal(inspect(rules, "rolo", 4, emptyExtras).next, 4);
  assert.ok(!rules[10].test("12000", extras));
  assert.ok(!rules[10].test("2001", extras));
  assert.ok(rules[10].test("2024", extras));
  assert.ok(!rules[23].test("12+1=3", extras));
  assert.ok(rules[23].test("3+4=7", extras));
}
assert.equal(variants.size, passwordVariants);
const punctuation = passwordRules(0)[3];
assert.ok(!punctuation.test("Rolo 5", extras));
assert.ok(!punctuation.test("Rolo★5", extras));
assert.ok(!punctuation.test("Rólo5", extras));
assert.ok(punctuation.test("Rolo5!", extras));
assert.ok(punctuation.test("Rolo_5", extras));
assert.equal(prime(1), false);
assert.equal(prime(73), true);
assert.equal(prime(91), false);
assert.equal(new Set(words.map(([word]) => word)).size, words.length);
for (const [i, [word]] of words.entries()) {
  const rules = wordRules(i);
  exercise(rules, word);
  assert.equal(words.filter(([w]) => inspect(rules, w, rules.length, extras).complete).length, 1);
  assert.equal(inspect(rules, word + "x", rules.length, extras).next, rules.length);
}
const noRepeats = wordRules(words.findIndex(([word]) => word === "crane"))[2];
assert.ok(!noRepeats.test("cranee", extras));
assert.ok(noRepeats.test("crow", extras));
const repeatedLetters = wordRules(words.findIndex(([word]) => word === "glass"))[2];
assert.ok(repeatedLetters.test("glass", extras));
assert.ok(!repeatedLetters.test("glast", extras));
console.log(
  `${variants.size} continuous password variants and ${words.length} word puzzles are solvable. Regression checks passed.`,
);
