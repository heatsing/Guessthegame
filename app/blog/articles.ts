import type { GuideId } from "@/lib/blog";
import movie from "@/lib/guide-articles/movie.json";
import book from "@/lib/guide-articles/book.json";
import size from "@/lib/guide-articles/size.json";
import logic from "@/lib/guide-articles/logic.json";
import word from "@/lib/guide-articles/word.json";

export type Diagram = { figure: string; items: string[]; caption: string };
export type Puzzle = { prompt: string; hint: string; answer: string; reason: string };
type Block = string | { heading: string } | Diagram | Puzzle;

export const articles: Record<GuideId, Block[]> = { movie, book, size, logic, word };

export function puzzleCount(id: GuideId) {
  return articles[id].filter((block) => typeof block === "object" && "prompt" in block).length;
}
