import type { playGames } from "./play/games";

export const colorGame = {
  slug: "guess-the-color",
  name: "Guess the Color",
  description: "Memorize a leaf’s color and remix it to help Pip blend in across seven daily stages.",
  rule: "Look at the leaf for three seconds. Move the available sliders to match Pip’s color as closely as you can, then check the match to see how many points you earned.",
} as const;

export const passwordGame = {
  slug: "guess-the-password",
  name: "Guess the Password",
  description: "Help Rolo open a treasure chest by keeping 35 rules true in one made-up password.",
  rule: "Edit one fictional password. Each new rule stays active. Fix broken rules as they appear and solve all 35 together. Never use a real password.",
} as const;

export const songGame = {
  slug: "guess-the-song",
  name: "Guess the Song",
  description: "Name the tune from a tiny audio clue. Unlock more seconds if you need them.",
  rule: "Listen to the 0.1-second melody, unlock more time if needed, and choose the song title. Shorter clues earn more points. Seven tracks per daily mix, or play unlimited practice.",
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
