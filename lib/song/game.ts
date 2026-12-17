import { dailyOrderSeed } from "../daily";
import { songs, songById, type Song } from "./catalog";

export const SONG_ROUNDS = 7;
export const CLIP_SECONDS = [0.1, 0.5, 1, 2, 4, 8, 15] as const;
const POINTS = [1000, 900, 800, 650, 500, 350, 200] as const;
export const WRONG_PENALTY = 75;
export const MAXIMUM_SCORE = SONG_ROUNDS * POINTS[0];

export type SongResult = { id: string; seconds: number; points: number; correct: boolean };
export type SongRun = {
  ids: string[];
  results: SongResult[];
  level: number;
  wrong: string[];
  heard: boolean;
};

function shuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let state = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    const j = (state >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function dailySongIds(date: string) {
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  const cycle = Math.floor(day / (songs.length / SONG_ROUNDS));
  const index = ((day % (songs.length / SONG_ROUNDS)) + songs.length / SONG_ROUNDS) % (songs.length / SONG_ROUNDS);
  // All players share the same seven tracks. A full five-day cycle uses every
  // catalog entry once, and each cycle reshuffles its order.
  const deck = shuffle(songs.map(s => s.id), dailyOrderSeed(String(cycle)));
  return deck.slice(index * SONG_ROUNDS, (index + 1) * SONG_ROUNDS);
}

export function practiceSongIds(seed: number, exclude: readonly string[] = []) {
  const available = songs.filter(song => !exclude.includes(song.id));
  return shuffle((available.length >= SONG_ROUNDS ? available : songs).map(s => s.id), seed).slice(0, SONG_ROUNDS);
}

export function newRun(ids: string[]): SongRun {
  return { ids, results: [], level: 0, wrong: [], heard: false };
}

export function scoreFor(level: number, wrong = 0) {
  return Math.max(0, (POINTS[level] ?? 0) - wrong * WRONG_PENALTY);
}

export function normalizeSong(value: string) {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
export function searchSongs(value: string): Song[] {
  const query = normalizeSong(value);
  if (!query) return [];
  const words = query.split(" ");
  return songs.filter(song => {
    const searchable = normalizeSong([song.title, song.credit, ...(song.aliases ?? [])].join(" "));
    return words.every(word => searchable.includes(word));
  }).sort((a, b) => {
    const rank = (song: Song) => normalizeSong(song.title).startsWith(query) ? 0 : 1;
    return rank(a) - rank(b) || a.title.localeCompare(b.title);
  }).slice(0, 8);
}

export function resolveRound(run: SongRun, correct: boolean): SongRun {
  const id = run.ids[run.results.length];
  if (!id) return run;
  return {
    ...run,
    results: [...run.results, { id, seconds: CLIP_SECONDS[run.level], correct, points: correct ? scoreFor(run.level, run.wrong.length) : 0 }],
    level: 0, wrong: [], heard: false,
  };
}

export function parseRun(raw: string, expectedIds?: readonly string[]): SongRun | null {
  try {
    const run = JSON.parse(raw) as SongRun;
    if (!run || !Array.isArray(run.ids) || run.ids.length !== SONG_ROUNDS || new Set(run.ids).size !== SONG_ROUNDS ||
        !run.ids.every(id => songById.has(id)) ||
        (expectedIds && run.ids.some((id, i) => id !== expectedIds[i])) ||
        !Array.isArray(run.results) || run.results.length > SONG_ROUNDS ||
        !run.results.every((r, i) => r.id === run.ids[i] && CLIP_SECONDS.some(s => s === r.seconds) &&
          Number.isInteger(r.points) && r.points >= 0 && r.points <= 1000 && typeof r.correct === "boolean" &&
          (r.correct || r.points === 0)) ||
        !Number.isInteger(run.level) || run.level < 0 || run.level >= CLIP_SECONDS.length ||
        !Array.isArray(run.wrong) || !run.wrong.every(id => songById.has(id)) ||
        new Set(run.wrong).size !== run.wrong.length || typeof run.heard !== "boolean") return null;
    return run;
  } catch { return null; }
}

export type MelodyNote = { frequency: number; seconds: number };
const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function melodyNotes(song: Song): MelodyNote[] {
  return song.melody.trim().split(/\s+/).map(token => {
    const [pitch, length = "1"] = token.split(":");
    const seconds = Number(length) * 60 / song.bpm;
    if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("Invalid note duration: " + token);
    if (pitch === "R") return { frequency: 0, seconds };
    const match = /^([A-G])([#b]?)([0-8])$/.exec(pitch);
    if (!match) throw new Error("Invalid note: " + token);
    const [, name, accidental, octave] = match;
    const midi = (Number(octave) + 1) * 12 + semitones[name] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
    return { frequency: 440 * Math.pow(2, (midi - 69) / 12), seconds };
  });
}
