import type { playGames } from "./play/games";

type GameSlug = (typeof playGames)[number]["slug"];
export type GuideId = "movie" | "book" | "size" | "logic" | "word";

export type GuidePost = {
  id: GuideId;
  slug: string;
  title: string;
  topic: string;
  summary: string;
  description: string;
  alt: string;
  game: GameSlug;
  related: [GuideId, GuideId];
};

export const posts: GuidePost[] = [
  {
    id: "movie", slug: "how-to-read-a-movie-plot-clue", game: "guess-the-movie",
    title: "How to Guess a Movie From Its Plot",
    topic: "Movies",
    summary: "Two sequels, one missing cowboy. Which detail tells you the movie?",
    description: "Learn to tell similar movies apart, then try six movie plot clues with optional hints, hidden answers, and the detail that gives each film away.",
    alt: "A green movie monster watches a film with a tub of popcorn and a ticket.",
    related: ["book", "logic"],
  },
  {
    id: "book", slug: "how-to-guess-a-book-from-story-clues", game: "guess-the-book",
    title: "How to Find a Book When You Only Remember the Plot",
    topic: "Books",
    summary: "Start with the scene you can still picture. Can you name all five books?",
    description: "Find a book by its plot, even if you forgot the title and author. Follow one scene from Treasure Island and test yourself on five classic books.",
    alt: "A rabbit examines a trail of footprints in a pop-up book with a sailing ship.",
    related: ["movie", "word"],
  },
  {
    id: "size", slug: "how-to-estimate-size-from-a-familiar-object", game: "guess-the-size",
    title: "How to Estimate Size Without a Ruler",
    topic: "Estimation",
    summary: "Will four photos fit on your wall? A quarter turn changes the answer.",
    description: "Estimate length with a sheet of paper, count gaps between photos, and check your units. Try four measurement puzzles with worked answers.",
    alt: "A giraffe compares three colored blocks with a tape measure.",
    related: ["logic", "word"],
  },
  {
    id: "logic", slug: "how-to-find-a-counterexample", game: "yes-or-no",
    title: "How to Find a Counterexample in a Logic Puzzle",
    topic: "Logic",
    summary: "Three rubber ducks race down a gutter. Can you prove who comes last?",
    description: "What is a counterexample? Run a three-duck race two ways, then solve five yes-or-no logic puzzles with hints and explanations for every answer.",
    alt: "A frog studies a line of three rubber ducks through a magnifying glass.",
    related: ["size", "movie"],
  },
  {
    id: "word", slug: "how-to-find-a-word-from-its-definition", game: "guess-the-word",
    title: "How to Find a Word From Its Definition",
    topic: "Words",
    summary: "Use the sentence to break a tie between words that almost mean the same thing.",
    description: "Find a word from its meaning with sentence clues, spelling hints, and six vocabulary puzzles. Try two words that each have a second meaning.",
    alt: "A purple bird on a pencil follows three letter balloons spelling A, B, C.",
    related: ["book", "logic"],
  },
];

export function blogPath(post: GuidePost) {
  return `/blog/${post.slug}`;
}

export function coverPath(id: GuideId | "header") {
  return `/blog/${id}.webp`;
}
