import { rule, type Rule } from "./engine";

// Each target has two ordinary, independently checkable meanings. The first
// anchors the run. Its second meaning is the final clue, never an answer choice.
export const words = [
  ["crane", "I can lift a steel beam.", "I am also a long-legged bird."],
  ["light", "I can pour through a window.", "I can also mean easy to carry."],
  ["mouse", "I can move a pointer across a screen.", "I am also a small rodent."],
  ["watch", "I can sit on your wrist.", "As a verb, I mean to look at something for a while."],
  ["stamp", "You can stick me on a letter.", "I also mean to bring your foot down hard."],
  ["spring", "I can stretch and bounce back.", "I am also the season that follows winter."],
  ["match", "A single strike can make me burn.", "I can also be a contest between two teams."],
  ["wave", "I can break on a beach.", "I am also a silent greeting made with a hand."],
  ["bank", "A river runs beside me.", "I can also hold your savings."],
  ["rock", "A geologist might put me in a collection.", "I am also a genre of guitar music."],
  ["seal", "I can keep an envelope shut.", "I am also a marine mammal with flippers."],
  ["scale", "I can tell you how heavy a parcel is.", "I am also a sequence of musical notes."],
  ["ring", "I can fit around a finger.", "I am also the sound a phone can make."],
  ["star", "I can shine in the night sky.", "I can also be the lead actor in a movie."],
  ["date", "You can circle me on a calendar.", "I am also a sweet fruit grown on a palm."],
  ["palm", "I am the part of your hand that holds a coin.", "I can also be a tree that grows coconuts."],
  ["nail", "You might hit me with a hammer.", "I also grow on the end of a finger."],
  ["train", "I carry passengers along tracks.", "As a verb, I mean to practice for an event."],
  ["bolt", "I can hold two pieces of metal together.", "I can also be a flash of lightning."],
  ["club", "Golfers swing me.", "I can also be a group that shares a hobby."],
  ["glass", "I am a material used for windows.", "I am also a container you drink from."],
  ["brush", "I can put paint on a wall.", "I also mean to touch something lightly in passing."],
  ["sink", "You might wash dishes in me.", "As a verb, I mean to go below the surface of water."],
  ["file", "I am a named collection of data on a computer.", "I am also a tool for smoothing rough edges."],
  ["shell", "I protect the soft body of a snail.", "I am also a program that reads your computer commands."],
  ["board", "You can write on me in a classroom.", "As a verb, I mean to get on a plane."],
  ["pitch", "A singer tries to hit the right one.", "A baseball player throws one toward the batter."],
  ["bark", "I cover the trunk of a tree.", "I am also a sound made by a dog."],
  ["coach", "I help athletes improve.", "I can also be a bus for long journeys."],
  ["dress", "I am a one-piece garment.", "As a verb, I mean to put clothes on."],
] as const;

const vowelCount = (s: string) => (s.match(/[aeiou]/g) ?? []).length;
const value = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0) - 96, 0);

export function wordRules(index: number): Rule[] {
  const [target, , second] = words[index % words.length];
  const vowels = vowelCount(target);
  const unique = new Set(target).size;
  const noRepeats = unique === target.length;
  const at = 1 + (index % (target.length - 2));
  const letter = target[at];
  const left = target[0] < target.at(-1)!;
  const clue =
    letter === "z" ? "after Y" : "before " + String.fromCharCode(letter.charCodeAt(0) + 1).toUpperCase();
  return [
    rule(
      `Use exactly ${target.length} letters.`,
      "Try a candidate that fits the clue above. Keep editing it.",
      (s) => s.length === target.length,
    ),
    rule(
      `Use exactly ${vowels} vowel${vowels === 1 ? "" : "s"}. Count A, E, I, O and U.`,
      "Count repeated vowels separately.",
      (s) => vowelCount(s) === vowels,
      { detail: (s) => "Vowels " + vowelCount(s) + " / " + vowels },
    ),
    rule(
      noRepeats ? "No letter can appear twice." : `Use exactly ${unique} distinct letters.`,
      noRepeats
        ? "Look for a letter you used more than once."
        : "One letter needs to appear twice.",
      (s) => new Set(s).size === (noRepeats ? s.length : unique),
    ),
    rule(
      "Include the letter immediately " + clue + " in the alphabet.",
      "That letter is " + letter.toUpperCase() + ".",
      (s) => s.includes(letter),
    ),
    rule(
      "The first letter comes " + (left ? "before" : "after") + " the last one in the alphabet.",
      "Compare the first and last letters from A to Z.",
      (s) => s.length >= 2 && (left ? s[0] < s.at(-1)! : s[0] > s.at(-1)!),
    ),
    rule(
      "Put " + letter.toUpperCase() + " in position " + (at + 1) + " from the left.",
      "Keep the other clues in mind as you move the letter.",
      (s) => s[at] === letter,
    ),
    rule(
      "The letters must add up to " + value(target) + ". Use A = 1, B = 2, up to Z = 26.",
      "The word begins with " + target[0].toUpperCase() + ". Use the live total to narrow down the other letters.",
      (s) => value(s) === value(target),
      { detail: (s) => "Letter sum " + value(s) + " / " + value(target) },
    ),
    rule(
      "Find the word that fits both meanings. " + second,
      "It begins with " + target.slice(0, 2).toUpperCase() + " and ends in " + target.at(-1)!.toUpperCase() + ".",
      (s) => s === target,
    ),
  ];
}
