import type { PlayGame } from "./types";
import { sizeRule } from "./result";

export const playGames = [
  {
    slug: "guess-the-movie",
    name: "Guess the Movie",
    answerType: "title",
    title: "Guess The Movie: Play the Daily Trivia Game",
    description: "Use a scene, event or character goal to guess the film. Try again, request a hint or reveal the answer.",
    rule: "Read the clue and enter a film title. Use a hint or try another title if needed. Score more than 80% to advance, or select Reveal answer to skip the clue. Follow the requested year format for a particular release.",
  },
  {
    slug: "guess-the-book",
    name: "Guess the Book",
    answerType: "title",
    title: "Guess The Book: Play the Daily Trivia Game",
    description: "Play Guess the Book, a free online book trivia game. Read a story clue, guess the title, and use hints or reveal the answer to see how the clues fit.",
    rule: "Look for the characters' choices and details that set their story apart. Guess the title or select Reveal answer to skip the question and continue to the next book.",
  },
  {
    slug: "guess-the-word",
    name: "Guess the Word",
    answerType: "title",
    title: "Guess The Word: Play the Daily Trivia Game",
    description: "Play an English vocabulary game. Guess the word from a written definition, its part of speech, and a sentence clue.",
    rule: "Read the definition and part of speech. Enter a single English word that fits the sentence and score more than 80% to unlock the next clue. You can try again or ask for a hint.",
  },
  {
    slug: "guess-the-plant",
    name: "Guess the Plant",
    answerType: "title",
    title: "Guess The Plant: Play the Daily Trivia Game",
    description: "Identify garden plants, trees, and houseplants from written clues about their appearance, growth, and habitat.",
    rule: "Compare the written clues about the plant’s form and where it grows. Enter the English common name, genus, or full scientific name requested. Score more than 80% to advance.",
  },
  {
    slug: "guess-the-size",
    name: "Guess the Size",
    answerType: "number",
    title: "Guess The Size: Play the Daily Trivia Game",
    description: "Estimate a measurement from written clues, check your accuracy and unlock the reference value and calculation.",
    rule: `Read the assumptions and enter a number in the unit shown. ${sizeRule} Adjust your estimate after seeing Too low or Too high.`,
  },
  {
    slug: "yes-or-no",
    name: "Yes or No?",
    answerType: "boolean",
    title: "Yes or No: Play the Daily Trivia Game",
    description: "Read the setup and decide whether the conclusion must follow. Choose a lily pad, check your reasoning, and tackle the next logic puzzle.",
    rule: "Choose Yes when the conclusion must follow. Choose No when a counterexample fits all the conditions. You can retry a wrong first guess before reading the explanation.",
  },
] as const satisfies readonly PlayGame[];

export function findPlayGame(slug: string) {
  return playGames.find((game) => game.slug === slug);
}

export function isPlayablePath(path: string) {
  return playGames.some(({ slug }) => path === `/${slug}/`);
}
