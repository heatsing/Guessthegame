import type { Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { DailyReset } from "@/components/DailyReset";
import { ColorPlayer } from "@/components/color/ColorPlayer";
import { colorChallengeDate } from "@/lib/color/challenge";
import { hsl } from "@/lib/color/model";
import { getQuestionStore } from "@/lib/play/store";
import { pageMetadata } from "@/lib/seo";

import archive from "../archive/page.module.css";
import styles from "./page.module.css";

export const metadata = pageMetadata(
  "/guess-the-color",
  "Guess the Color: Daily Color Memory Game | Guess the Game",
  "Memorize a leaf for three seconds and change Pip’s color to match. Play four free color-matching stages with a new challenge every day.",
  { absoluteTitle: true },
);

export const viewport: Viewport = { themeColor: "#faf6e9" };

const practiceColors = [
  {
    title: "Match the teal leaf",
    leaf: { hue: 166, saturation: 33, lightness: 60 },
    guess: { hue: 166, saturation: 79, lightness: 60 },
    leafDescription: "A muted teal swatch",
    guessDescription: "A vivid teal swatch",
    explanation: "Lower Saturation. Both swatches have the same hue and lightness settings. Lowering saturation brings Pip’s teal closer to the leaf’s softer shade.",
  },
  {
    title: "Match the orange leaf",
    leaf: { hue: 27, saturation: 70, lightness: 65 },
    guess: { hue: 27, saturation: 70, lightness: 41 },
    leafDescription: "A light orange swatch",
    guessDescription: "A dark orange swatch",
    explanation: "Raise Lightness. Pip already has the right hue and saturation. Move Lightness up until the orange looks as light as the leaf.",
  },
];

export default async function GuessTheColorPage({ searchParams }: PageProps<"/guess-the-color">) {
  await connection();
  const today = colorChallengeDate();
  const { date } = await searchParams;
  if (date !== undefined && (
    typeof date !== "string" || !z.string().date().safeParse(date).success || date >= today
  )) notFound();
  const status = await getQuestionStore()
    .then((store) => store.editionStatus(date ?? today))
    .catch(() => "blocked" as const);
  if (date && status !== "active") notFound();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <nav aria-label="Site">
          <Brand className={styles.brand} />
          <Link href="/#games">Games</Link>
        </nav>
      </header>
      <main className={styles.main}>
        <div className={archive.editionLinks}>
          {date ? (
            <>
              <time dateTime={date}>{date}</time>
              <Link href="/guess-the-color" prefetch={false}>Play today</Link>
            </>
          ) : <DailyReset day={today} />}
          <Link href="/archive" prefetch={false}>Past games</Link>
        </div>
        {status === "blocked" ? (
          <>
            <h1 id="color-game-title">Guess the Color</h1>
            <p role="status">This challenge is unavailable. Please try again later.</p>
          </>
        ) : (
          <ColorPlayer date={date ?? today} archived={Boolean(date)} key={date ?? today} />
        )}
        <article className={styles.guide} aria-labelledby="color-rules">
          <section>
            <h2 id="color-rules">How to play Guess the Color</h2>
            <p>Guess the Color is a free daily color memory game. You get three seconds to study a leaf, then use color sliders to recreate the shade on Pip the chameleon. The four stages start with one slider at a time and finish by combining hue and saturation.</p>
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
            <p>On the final stage, set the hue first. If a teal leaf looked muted, move toward blue-green, then lower the saturation.</p>
          </section>

          <section>
            <h2>How the four stages work</h2>
            <p>Stages 1–3 give you one slider each, in the order hue, saturation, and lightness. Stage 4 combines hue and saturation. If a slider is missing, the game has already matched that setting to the leaf.</p>
            <p>Each stage earns up to <strong>100 points</strong>, for a daily total of <strong>400</strong>. The game compares the red, green, and blue values of Pip and the leaf. The closer the two colors, the higher the score. An exact match earns 100 points, and any score lets you continue.</p>
          </section>

          <section>
            <h2>How to remember a color in three seconds</h2>
            <p>Give the shade a short label while the leaf is visible. Start with a color family, then add the detail that makes it distinctive. For example, “muted yellow-green” gives you a direction on the hue wheel and reminds you to lower saturation. A familiar shade such as sea glass or ripe peach can also give you a starting point.</p>
            <p>After you check your match, compare the result swatches and name the biggest difference. If Pip kept landing too dark, try judging lightness earlier on the next stage. Change one slider at a time so you can see what each adjustment does.</p>
          </section>

          <section>
            <h2>Practice comparing two colors</h2>
            <p>Look at each pair and decide which slider would bring Pip closer to the target. Open the explanation to check your reasoning.</p>
            <div className={styles.practice}>
              {practiceColors.map(({ title, leaf, guess, leafDescription, guessDescription, explanation }) => (
                <div className={styles.exercise} key={title}>
                  <h3>{title}</h3>
                  <div className={styles.swatches}>
                    <figure>
                      <span className={styles.swatch} style={{ backgroundColor: hsl(leaf) }} role="img" aria-label={leafDescription} />
                      <figcaption>Target leaf</figcaption>
                    </figure>
                    <figure>
                      <span className={styles.swatch} style={{ backgroundColor: hsl(guess) }} role="img" aria-label={guessDescription} />
                      <figcaption>Pip’s guess</figcaption>
                    </figure>
                  </div>
                  <details>
                    <summary>Which slider should I move?</summary>
                    <p>{explanation}</p>
                  </details>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2>Common questions</h2>
            <dl className={styles.questions}>
              <div>
                <dt>When does the daily color challenge reset?</dt>
                <dd>A new challenge starts at midnight Beijing time (UTC+8). {date
                  ? "Past games stay on the date you chose. Select Play today to see the latest challenge."
                  : "Return to this tab after the reset to start the new set."}</dd>
              </div>
              <div>
                <dt>Does everyone get the same colors?</dt>
                <dd>Yes. The four target colors are set by the challenge date, so players on the same daily challenge can compare stage scores.</dd>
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
