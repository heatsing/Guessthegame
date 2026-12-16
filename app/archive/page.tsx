import Link from "next/link";
import { connection } from "next/server";
import { z } from "zod";

import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { dailyDate, isDailyClueGame } from "@/lib/daily";
import { playGames } from "@/lib/play/games";
import { getQuestionStore } from "@/lib/play/store";
import { pageMetadata } from "@/lib/seo";

import styles from "./page.module.css";

export const metadata = pageMetadata(
  "/archive",
  "Past daily games",
  "Pick a date to play past movie, book, word, logic and color challenges.",
);

const games = playGames.filter(({ slug }) => isDailyClueGame(slug));
const dateLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" });
const calendarDay = z.string().date();

async function pastDates() {
  const today = dailyDate();
  try {
    const store = await getQuestionStore();
    const dates = await store.listEditionDates();
    return dates.filter((date) => date < today && calendarDay.safeParse(date).success).sort().reverse();
  } catch {
    return null;
  }
}

export default async function ArchivePage() {
  await connection();
  const dates = await pastDates();
  return (
    <>
      <header className={styles.header}>
        <nav aria-label="Site">
          <Brand className={styles.brand} />
          <Link href="/#games" prefetch={false}>Today’s games</Link>
        </nav>
      </header>
      <main className={styles.main}>
        <h1>Past daily games</h1>
        <p>Choose a day and a game. Dates follow Beijing time.</p>
        {dates === null ? (
          <p>Past games are temporarily unavailable. Please try again later.</p>
        ) : dates.length === 0 ? (
          <p>No past games are available yet.</p>
        ) : (
          dates.map((date) => (
            <section key={date} aria-labelledby={`day-${date}`}>
              <h2 id={`day-${date}`}><time dateTime={date}>{dateLabel.format(new Date(date))}</time></h2>
              <ul>
                {games.map(({ slug, name }) => (
                  <li key={slug}>
                    <Link href={`/${slug}?mode=daily&date=${date}`} prefetch={false}>{name}</Link>
                  </li>
                ))}
                <li><Link href={`/guess-the-color?date=${date}`} prefetch={false}>Guess the Color</Link></li>
              </ul>
            </section>
          ))
        )}
      </main>
      <SiteFooter />
    </>
  );
}
