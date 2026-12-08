import { randomInt } from "node:crypto";
import { Fredoka, Lilita_One } from "next/font/google";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { passwordVariants } from "@/lib/continuous/password";
import { words } from "@/lib/continuous/word";
import { ContinuousPlayer } from "./ContinuousPlayer";
import styles from "./ContinuousPage.module.css";

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-game-fredoka", display: "swap" });
const lilita = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-game-lilita", display: "swap" });

export function ContinuousPage({ game }: { game: "word" | "password" }) {
  const word = game === "word";
  return (
    <div className={`${styles.page} ${fredoka.variable} ${lilita.variable}`}>
      <header className={styles.header}>
        <Brand className={styles.brand} />
        <Link href="/#games">All games</Link>
      </header>
      <main className={styles.main}>
        <ContinuousPlayer seed={randomInt(word ? words.length : passwordVariants)} game={game} />
        <nav className={styles.links} aria-label="Game modes">
          {word ? (
            <Link href="/guess-the-word?mode=daily">Play daily words</Link>
          ) : (
            <Link href="/guess-the-word?mode=continuous">Try the word challenge</Link>
          )}
          {word && <Link href="/guess-the-password">Try the password game</Link>}
          <a href="#guide">How to play</a>
        </nav>
        <article className={styles.copy} id="guide">
          <h2>{word ? "One word, two meanings" : "How to play Guess the Password"}</h2>
          {word ? (
            <>
              <p>
                Start with the meaning above the balloons. Try an English word and keep editing it as new clues
                appear. The balloons show your letters in order. Every clue stays active. Only a word that fits
                both meanings and every letter rule wins.
              </p>
              <h3>Use the letters to narrow it down</h3>
              <p>
                Suppose the clue is “I can be the end of a pencil.” TIP and ERASER both sound possible. A
                three-letter rule rules out ERASER. A second meaning, “advice you can use,” confirms TIP. For a
                letter sum, count each letter separately. TIP gives 20 + 9 + 16 = 45.
              </p>
              <p>
                Choose Next word after solving to keep playing. This mode has no daily cap. Daily letter balloons
                are still available separately.
              </p>
            </>
          ) : (
            <>
              <p>
                Invent one playful string for Rolo the raccoon. Keep editing that same string as the rules pile up.
                A new rule appears only when all earlier ones hold together. Open Passed rules to review them. A
                broken rule moves back up next to the editor.
              </p>
              <h3>Why did my digit sum change?</h3>
              <p>
                Adding 2024 adds eight to the sum because the game reads 2 + 0 + 2 + 4. A number in a snack or a
                color code counts too. Try changing a spare digit before touching a year you already solved.
              </p>
              <h3>How do the Roman numerals work?</h3>
              <p>
                Each uninterrupted group of uppercase Roman letters counts as one numeral from I through X. IV.V
                gives 4 × 5 = 20. Separate groups with a dot and use lowercase for words that contain Roman
                letters.
              </p>
              <h3>When does the chest open?</h3>
              <p>
                All 35 rules must pass at once. There is no timer or daily limit. Play again for new clues. This is
                a puzzle, so always use a fictional code. The game checks your text in this tab and clears the
                attempt when you reload.
              </p>
            </>
          )}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
