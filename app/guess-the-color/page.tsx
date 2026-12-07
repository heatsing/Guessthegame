import type { Viewport } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { ColorPlayer } from "@/components/color/ColorPlayer";
import { colorChallengeDate } from "@/lib/color/challenge";
import { pageMetadata } from "@/lib/seo";

import styles from "./page.module.css";

export const metadata = pageMetadata(
  "/guess-the-color",
  "Guess the Color: Daily Color Memory Game | Guess the Game",
  "Memorize a leaf for three seconds and change Pip’s color to match. Play seven free color-matching stages with a new challenge every day.",
  { absoluteTitle: true },
);

export const viewport: Viewport = { themeColor: "#faf6e9" };

export default async function GuessTheColorPage() {
  await connection();
  const date = colorChallengeDate();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <nav aria-label="Site">
          <Brand className={styles.brand} />
          <Link href="/#games">Games</Link>
        </nav>
      </header>
      <main className={styles.main}>
        <ColorPlayer date={date} key={date} />
        <section aria-labelledby="color-rules" className={styles.rules}>
          <h2 id="color-rules">How to play Guess the Color</h2>
          <ol>
            <li>Show the leaf and remember its color before it disappears after three seconds.</li>
            <li>Move the sliders to help Pip blend in. Use the arrow keys or drag the sliders with your finger.</li>
            <li>Check your match, compare Pip and the leaf, then move on to the next stage.</li>
          </ol>
          <p>Each stage is worth up to 100 points. There are seven stages in the daily challenge, and a new set begins at midnight UTC−6.</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
