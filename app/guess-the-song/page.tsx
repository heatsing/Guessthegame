import { randomInt } from "node:crypto";
import { Fredoka, Lilita_One } from "next/font/google";
import Link from "next/link";
import { connection } from "next/server";
import { Brand } from "@/components/Brand";
import { DailyReset } from "@/components/DailyReset";
import { SiteFooter } from "@/components/SiteFooter";
import { SongPlayer } from "@/components/song/SongPlayer";
import { dailyDate } from "@/lib/daily";
import { pageMetadata } from "@/lib/seo";
import { dailySongIds, practiceSongIds } from "@/lib/song/game";
import styles from "./page.module.css";

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-song-body", display: "swap" });
const lilita = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-song-display", display: "swap" });

export const metadata = pageMetadata(
  "/guess-the-song",
  "Guess the Song: Free Daily Music Guessing Game | Guess the Game",
  "Can you name a song from 0.1 seconds? Listen to classic melodies, unlock longer audio clues and guess seven tracks daily or play unlimited music challenges.",
  { absoluteTitle: true },
);

export default async function GuessTheSongPage({ searchParams }: PageProps<"/guess-the-song">) {
  await connection();
  const params = await searchParams;
  const mode = params.mode === "practice" ? "practice" : "daily";
  const date = dailyDate();
  const ids = mode === "daily" ? dailySongIds(date) : practiceSongIds(randomInt(2147483647));
  return (
    <div className={`${styles.page} ${fredoka.variable} ${lilita.variable}`}>
      <header className={styles.header}>
        <Brand className={styles.brand} />
        <Link href="/#games">All games</Link>
      </header>
      <main className={styles.main}>
        {mode === "daily" && <DailyReset day={date} />}
        <SongPlayer key={mode + ":" + date} mode={mode} date={date} initialIds={ids} />
        <article className={styles.guide} id="how-to-play">
          <h2>How to play Guess the Song</h2>
          <p>Guess the Song is a free music guessing game. Listen to a short instrumental melody and try to identify it by title. If you need more time, unlock a longer clip and listen again. The fewer seconds you unlock, the more potential points you keep.</p>
          <ol>
            <li>Press Play to hear the first 0.1 seconds of the melody. Use headphones or turn on your speakers.</li>
            <li>Choose Hear more or a longer duration to listen to up to 15 seconds. Unlocking more time lowers the available score.</li>
            <li>Type a song title or composer in the search field, then pick your answer. An incorrect guess subtracts 75 points.</li>
            <li>Identify seven tracks to finish your mix. You can skip a song for zero points.</li>
          </ol>
          <h2>Daily music challenge or unlimited practice?</h2>
          <p>The daily mix has seven songs selected for the current date and is the same for everyone. It refreshes at midnight Beijing time (UTC+8). Try unlimited mode to play additional mixes whenever you want. Progress stays in your browser tab, and you can copy your completed score without revealing the answers.</p>
          <h2>What music can I guess?</h2>
          <p>Our current catalog features 35 familiar traditional songs, carols and classical compositions. Each audio clue is a newly synthesized instrumental arrangement of a public-domain melody, not a recording taken from a streaming service. Listen for rhythm, intervals and the shape of the tune.</p>
          <Link href="/#games">Explore more guessing games</Link>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
