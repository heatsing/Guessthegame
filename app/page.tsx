import { randomInt } from "node:crypto";

import { Fredoka, Lilita_One } from "next/font/google";
import Link from "next/link";
import { connection } from "next/server";

import { Treasure } from "@/components/continuous/Treasure";
import { GeoArt } from "@/components/country/GeoArt";
import { SongArt } from "@/components/song/SongArt";
import { Brand } from "@/components/Brand";
import { GuideArt } from "@/components/home/GuideArt";
import { HomeGameArt } from "@/components/home/HomeGameArt";
import { HomeHeroArt } from "@/components/home/HomeHeroArt";
import { HomePuzzles } from "@/components/home/HomePuzzles";
import { blogPath, posts } from "@/lib/blog";
import { dailyRoundLimit } from "@/lib/daily";
import { featuredGame, colorGame, passwordGame, songGame, countryGame, flagGame } from "@/lib/home-games";
import { legalNav } from "@/lib/legal/nav";
import { playGames } from "@/lib/play/games";
import { loadPuzzlePreview } from "@/lib/play/service";
import { homeDescription, homeTitle, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

import styles from "./home.module.css";

export const metadata = pageMetadata("/", homeTitle, homeDescription, { absoluteTitle: true });

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-home-fredoka", display: "swap" });
const lilita = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-home-lilita", display: "swap" });
const colorLetters = ["#ff718d", "#ffd751", "#86e287", "#5abcfa", "#a581ed"];
const featuredGuides = posts.filter(({ game }) => game === "guess-the-movie" || game === "guess-the-book" || game === "guess-the-size").slice(0, 3);

function Arrow() {
  return <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 10h12m-4-4 4 4-4 4" /></svg>;
}

function Shuffle() {
  return <svg width="22" height="20" viewBox="0 0 24 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4h3c4 0 8 12 12 12h5M2 16h3c1.5 0 3-1.8 4.5-4m4.5-4.5c1-1.9 2-3.5 3.5-3.5H22m-3-3 3 3-3 3m0 6 3 3-3 3" /></svg>;
}

function Calendar() {
  return <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="25" height="24" rx="4" fill="#faf4ff" /><path d="M3 10a4 4 0 0 1 4-4h17a4 4 0 0 1 4 4v4H3Z" fill="#b38bf4" /><path d="M10 3v6m11-6v6M9 19h1m5 0h1m5 0h1M9 24h1m5 0h1m5 0h1" /></svg>;
}

function Sparkles() {
  return <svg width="38" height="39" viewBox="0 0 38 39" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="#ffda55"><path d="M25 1q1 8 9 10-8 2-9 10-1-8-9-10 8-2 9-10ZM10 18q1 7 8 9-7 2-8 9-1-7-8-9 7-2 8-9Z" /></svg>;
}

export default async function Home() {
  await connection();
  const [quick, movie] = await Promise.all([loadPuzzlePreview("yes-or-no"), loadPuzzlePreview("guess-the-movie")]);
  const year = new Date().getUTCFullYear();
  const games = [...playGames, colorGame, passwordGame, songGame, countryGame, flagGame];
  const randomGame = games[randomInt(games.length)];
  const featureColor = featuredGame.slug === colorGame.slug;

  return (
    <div className={`${styles.page} ${fredoka.variable} ${lilita.variable}`}>
      <header className={styles.container}>
        <nav className={styles.header} aria-label="Main">
          <Brand className={styles.brand} />
          <div className={styles.headerLinks}>
            <a className={styles.gamesLink} href="#games">Games</a>
            <Link href="/blog">Blog</Link>
            <Link href={`/${randomGame.slug}`} prefetch={false} className={styles.goldButton}>
              <Shuffle /> <span>Surprise me</span>
            </Link>
          </div>
        </nav>
      </header>

      <main className={styles.container}>
        <section className={styles.hero} aria-labelledby="featured-game-title">
          <div className={styles.heroCopy}>
            {featuredGame.badge && <p className={styles.badge}>{featuredGame.badge}</p>}
            {featureColor ? (
              <h1 id="featured-game-title" aria-label={featuredGame.name}>Guess the <span className={styles.rainbowWord} aria-hidden="true">
                {Array.from("Color", (letter, index) => <span style={{ color: colorLetters[index] }} key={index}>{letter}</span>)}
              </span></h1>
            ) : <h1 id="featured-game-title">{featuredGame.name}</h1>}
            <p className={styles.tagline}>{featuredGame.tagline}</p>
            <Link className={`${styles.goldButton} ${styles.heroButton}`} href={`/${featuredGame.slug}`} prefetch={false}>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 2.4a1.5 1.5 0 0 1 2.3-1.3l14.8 9.6a1.5 1.5 0 0 1 0 2.6L7.3 22.9A1.5 1.5 0 0 1 5 21.6Z" /></svg>
              Play now
            </Link>
          </div>
          {featureColor ? <HomeHeroArt /> : <HomeGameArt slug={featuredGame.slug} />}
        </section>

        <section id="games" className={styles.games} aria-labelledby="games-title">
          <div className={styles.sectionHead}>
            <h2 id="games-title">More daily games</h2>
            <p className={styles.daily}><Calendar /> Up to {dailyRoundLimit} puzzles per game · New every day</p>
          </div>
          <ul className={styles.gameGrid}>
            {playGames.map(({ slug, name }) => (
              <li key={slug}>
                <Link href={`/${slug}?mode=daily`} prefetch={false} className={styles.gameCard} data-game={slug}>
                  <span className={styles.cardHeading}><strong>{name}</strong><span className={styles.cardArrow}><Arrow /></span></span>
                  <HomeGameArt slug={slug} />
                </Link>
                <Link href={`/${slug}`} prefetch={false} className={styles.practiceLink} aria-label={`Practice ${name}`}>
                  Practice
                </Link>
              </li>
            ))}
            <li>
              <Link href="/guess-the-song" prefetch={false} className={styles.gameCard} data-game="guess-the-song">
                <span className={styles.cardHeading}><strong>{songGame.name}</strong><span className={styles.cardArrow}><Arrow /></span></span>
                <div className={styles.songArt}><SongArt /></div>
              </Link>
              <Link href="/guess-the-song?mode=practice" prefetch={false} className={styles.practiceLink} aria-label="Practice Guess the Song">Practice</Link>
            </li>
            {[countryGame, flagGame].map(game => (
              <li key={game.slug}>
                <Link href={`/${game.slug}`} prefetch={false} className={styles.gameCard} data-game={game.slug}>
                  <span className={styles.cardHeading}><strong>{game.name}</strong><span className={styles.cardArrow}><Arrow /></span></span>
                  <GeoArt kind={game.slug === "guess-the-country" ? "country" : "flag"} />
                </Link>
                <Link href={`/${game.slug}?mode=practice`} prefetch={false} className={styles.practiceLink} aria-label={`Practice ${game.name}`}>Practice</Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.puzzles} aria-labelledby="continuous-games">
          <div className={styles.sectionHead}>
            <h2 id="continuous-games">Continuous challenges</h2>
          </div>
          <div className={styles.continuous}>
            <Link href="/guess-the-password" className={styles.longCard} prefetch={false}>
              <div><strong>{passwordGame.name}</strong><span>One password. 35 rules.</span></div>
              <div className={styles.rolo}><Treasure /></div>
              <span className={styles.cardArrow}><Arrow /></span>
            </Link>
            <Link href="/guess-the-word?mode=continuous" className={styles.longCard} prefetch={false}>
              <div><strong>Guess the Word</strong><span>One word. Two meanings.</span></div>
              <div className={styles.wordArt}><HomeGameArt slug="guess-the-word" /></div>
              <span className={styles.cardArrow}><Arrow /></span>
            </Link>
          </div>
        </section>

        <section className={styles.puzzles} aria-labelledby="puzzles-title">
          <div className={styles.sectionHead}>
            <h2 id="puzzles-title" className={styles.puzzleHeading}>Try a puzzle <Sparkles /></h2>
          </div>
          <HomePuzzles quickRound={quick} movieRound={movie} />
        </section>

        <section className={styles.blog} aria-labelledby="blog-title" id="guides">
          <div className={styles.sectionHead}>
            <h2 id="blog-title">From the blog</h2>
            <Link href="/blog" className={styles.textLink}>All guides <Arrow /></Link>
          </div>
          <ul className={styles.guides}>
            {featuredGuides.map(post => (
              <li key={post.slug}>
                <Link href={blogPath(post)}>
                  <GuideArt game={post.game} />
                  <strong>{post.title}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={styles.footer}>
        <svg className={styles.wave} viewBox="0 0 1280 64" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 33c163-69 285 18 464-5s283 16 444 5 220-39 372-4v35H0Z" fill="#ddf8e6" />
          <path d="M0 33c163-69 285 18 464-5s283 16 444 5 220-39 372-4" fill="none" stroke="#9bdcc3" strokeWidth="2.2" />
        </svg>
        <svg className={styles.footerBug} viewBox="0 0 200 62" aria-hidden="true" stroke="#2b1443" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 52c20-17 39 10 62-3 27-16 17-43-1-35-19 11-4 35 31 33 15-1 39-14 55-24" fill="none" strokeDasharray="6 6" />
          <g transform="translate(169 27) rotate(-28)">
            <path d="M-2-12c-20-5-20-21-9-16 6 2 10 9 11 14m5 0c-9-16 2-26 7-16 3 5 0 11-5 17" fill="#fffdfa" />
            <ellipse cx="8" cy="0" rx="20" ry="15" fill="#ff8079" />
            <path d="M4-13q3 11 19 23" fill="none" />
            <path d="M14-7h.1m8 5h.1m-6 9h.1" strokeWidth="4.8" />
            <ellipse cx="-10" cy="1" rx="10" ry="11" fill="#35204d" />
            <path d="M-16-4q0-7-7-8m5 13q-6-2-10-1" fill="none" />
          </g>
        </svg>
        <div className={`${styles.container} ${styles.footerInner}`}>
          <div className={styles.footerIdentity}>
            <Brand className={styles.brand} />
            <small>© {year} {site.name}</small>
          </div>
          <nav className={styles.footerLinks} aria-label="Footer">
            {legalNav.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
        </div>
      </footer>
    </div>
  );
}
