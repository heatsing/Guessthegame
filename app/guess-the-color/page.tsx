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
        <article className={styles.guide} aria-labelledby="color-rules">
          <section>
            <h2 id="color-rules">How to play Guess the Color</h2>
            <p>Guess the Color is a free daily color memory game. You get three seconds to study a leaf, then use color sliders to recreate the shade on Pip the chameleon. The seven stages start with one slider at a time and build up to mixing a color with all three.</p>
            <ol>
              <li>Select <strong>Show the leaf for 3 seconds</strong>. Notice its color family, how vivid it looks, and how light or dark it is.</li>
              <li>When the leaf disappears, adjust the available sliders. Pip changes color as you move them, and you can take your time with the match.</li>
              <li>Select <strong>Check color</strong>. Compare Pip with the leaf and use what you notice on the next stage.</li>
            </ol>
          </section>

          <section>
            <h2>What the color sliders change</h2>
            <dl className={styles.sliders}>
              <div>
                <dt>Hue</dt>
                <dd>Changes the color family. Move around the color wheel to find a red, green, blue, or a shade between them.</dd>
              </div>
              <div>
                <dt>Saturation</dt>
                <dd>Changes how vivid the color looks. Lower saturation takes it toward gray. Higher saturation makes it richer.</dd>
              </div>
              <div>
                <dt>Lightness</dt>
                <dd>Moves the shade toward black or white. Use it when Pip has the right hue but looks too dark or pale.</dd>
              </div>
            </dl>
            <p>When a stage gives you several sliders, start with hue and then adjust lightness and saturation. If you remember a pale teal, get Pip to the blue-green part of the wheel first. Then lighten the shade and lower saturation if it still looks too vivid.</p>
          </section>

          <section>
            <h2>How the seven stages work</h2>
            <p>Stages 1–3 give you one slider each, in the order hue, saturation, and lightness. Stage 4 combines hue and saturation. Stage 5 combines hue and lightness. The final two stages let you adjust all three. If a slider is missing, the game has already matched that setting to the leaf.</p>
            <p>Each stage earns up to <strong>100 points</strong>, for a daily total of <strong>700</strong>. The game compares the red, green, and blue values of Pip and the leaf. The closer the two colors, the higher the score. An exact match earns 100 points, and any score lets you continue.</p>
          </section>

          <section>
            <h2>Common questions</h2>
            <dl className={styles.questions}>
              <div>
                <dt>When does the daily color challenge reset?</dt>
                <dd>A new challenge starts at midnight UTC−6. Reload the page after the reset to start the new set.</dd>
              </div>
              <div>
                <dt>Can I play with a keyboard or on a phone?</dt>
                <dd>Yes. Drag the slider with your finger, or press Tab to focus a slider and use the arrow keys to fine-tune it.</dd>
              </div>
              <div>
                <dt>What happens if I refresh during a challenge?</dt>
                <dd>Completed stages are saved in the same browser tab for the current challenge. If you refresh while working on a stage, you can view that stage’s leaf again and make a new match.</dd>
              </div>
            </dl>
          </section>

          <nav className={styles.guideLinks} aria-label="More ways to play">
            <a href="#color-game-title">Back to the color challenge</a>
            <Link href="/#games">Browse more daily games</Link>
          </nav>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
