import type { Metadata, Viewport } from "next";
import { Fredoka, Lilita_One } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { ContinuousPage } from "@/components/continuous/ContinuousPage";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { GamePlayer } from "@/components/play/GamePlayer";
import { DailyReset } from "@/components/DailyReset";
import { dailyDate, isDailyClueGame } from "@/lib/daily";
import { gameGuides } from "@/lib/play/game-guides";
import { findPlayGame, playGames } from "@/lib/play/games";
import { loadGame } from "@/lib/play/service";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

import { GameGuide } from "./GameGuide";
import archive from "../archive/page.module.css";
import styles from "./game-page.module.css";

export const viewport: Viewport = {
  themeColor: "#f7efff",
};

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-game-fredoka", display: "swap" });
const lilita = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-game-lilita", display: "swap" });

export async function generateMetadata({ params }: PageProps<"/[game]">): Promise<Metadata> {
  const { game } = await params;
  const config = findPlayGame(game);
  if (!config) notFound();

  return pageMetadata(`/${config.slug}`, `${config.title} | ${site.name}`, config.description, {
    absoluteTitle: true,
  });
}

const difficulties = ["easy", "medium", "hard"];

export default async function GamePage({ params, searchParams }: PageProps<"/[game]">) {
  const { game } = await params;
  const config = findPlayGame(game);
  if (!config) notFound();
  await connection();

  const { topic, difficulty, mode, date } = await searchParams;
  const today = mode === "daily" ? dailyDate(new Date(), config.slug) : undefined;
  if (date !== undefined && (
    !today || !isDailyClueGame(config.slug) || typeof date !== "string" ||
    !z.string().date().safeParse(date).success || date >= today
  )) notFound();
  if (config.slug === "guess-the-word" && mode === "continuous") {
    return <ContinuousPage game="word" />;
  }
  const daily = date ?? today;
  const filters = {
    topic: typeof topic === "string" && /^[a-z0-9-]{1,80}$/.test(topic) ? topic : undefined,
    difficulty: typeof difficulty === "string" && difficulties.includes(difficulty) ? difficulty : undefined,
  };
  const { round, topics, dailyCount, edition } = await loadGame(config, filters, daily);
  if (date && (!edition || !round)) notFound();
  const selection: Partial<typeof filters> = edition ? {} : filters;
  const storageScope = daily ? `daily:${daily}${edition ? `:${edition}` : ""}` : undefined;
  const related = playGames
    .filter(({ slug }) => slug !== config.slug)
    .toSorted((a, b) => Number(b.answerType === config.answerType) - Number(a.answerType === config.answerType));

  return (
    <div className={[styles.page, fredoka.variable, lilita.variable].join(" ")} data-game-theme={config.slug}>
      <header className={styles.header}>
        <nav aria-label="Site">
          <Brand className={styles.brand} />
          <div className={styles.navLinks}>
            <Link href="/#games" prefetch={false}>Games</Link>
            <Link href="/blog">Blog</Link>
          </div>
        </nav>
      </header>

      <main className={styles.main}>
        <section className={styles.play} id="play" aria-labelledby="game-title" tabIndex={-1}>
          {daily && isDailyClueGame(config.slug) && (
            <div className={archive.editionLinks}>
              {date ? (
                <>
                  <time dateTime={date}>{date}</time>
                  <Link href={`/${config.slug}?mode=daily`} prefetch={false}>Play today</Link>
                </>
              ) : <DailyReset day={daily} />}
              <Link href="/archive" prefetch={false}>Past games</Link>
            </div>
          )}
          {daily && !round ? (
            <>
              <h1 id="game-title">{config.name}</h1>
              <p role="status">This daily set is unavailable. Please try again later.</p>
            </>
          ) : (
            <GamePlayer
              key={JSON.stringify([config.slug, storageScope, selection.topic, selection.difficulty])}
              gameName={config.name}
              gameSlug={config.slug}
              initialRound={round}
              selection={selection}
              storageScope={storageScope}
              daily={daily}
              roundLimit={daily && dailyCount ? dailyCount : undefined}
            />
          )}

          {config.slug === "guess-the-word" && (
            <Link className={styles.rulesLink} href="/guess-the-word?mode=continuous">
              Try continuous mode →
            </Link>
          )}
          <div className={styles.playTools}>
            {edition ? (
              <Link className={styles.rulesLink} href={`/${config.slug}`} prefetch={false}>Play practice questions</Link>
            ) : (
              <details className={styles.questionFilters} open={Boolean(selection.topic || selection.difficulty)}>
                <summary>Question filters</summary>
                <form className={styles.filters} action={`/${config.slug}`} aria-label="Choose questions">
                  {daily && <input type="hidden" name="mode" value="daily" />}
                  {topics.length > 1 && (
                    <label>
                      Topic
                      <select name="topic" defaultValue={selection.topic ?? ""}>
                        <option value="">All topics</option>
                        {topics.map((entry) => <option key={entry.slug} value={entry.slug}>{entry.name}</option>)}
                      </select>
                    </label>
                  )}
                  <label>
                    Difficulty
                    <select name="difficulty" defaultValue={selection.difficulty ?? ""}>
                      <option value="">Any difficulty</option>
                      {difficulties.map((level) => <option key={level} value={level}>{level[0].toUpperCase() + level.slice(1)}</option>)}
                    </select>
                  </label>
                  <button type="submit">Apply</button>
                </form>
              </details>
            )}
            <a className={styles.rulesLink} href="#rules">How to play</a>
          </div>
        </section>

        <GameGuide game={config} guide={gameGuides[config.slug]} related={related} />
      </main>
      <SiteFooter />
    </div>
  );
}
