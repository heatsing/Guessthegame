import type { playGames } from "./play/games";

export const colorGame = {
  slug: "guess-the-color",
  name: "Guess the Color",
  description: "Memorize a leaf’s color and remix it to help Pip blend in across seven daily stages.",
  rule: "Look at the leaf for three seconds. Move the available sliders to match Pip’s color as closely as you can, then check the match to see how many points you earned.",
} as const;

type FeaturedGame = {
  slug: typeof colorGame.slug | (typeof playGames)[number]["slug"];
  name: string;
  tagline: string;
  badge?: string;
};

export const featuredGame: FeaturedGame = {
  ...colorGame,
  tagline: "Match the leaf to help Pip hide.",
  badge: "New game",
};
