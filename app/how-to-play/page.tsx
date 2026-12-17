import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { StaticPage } from "@/components/StaticPage";
import { colorGame, passwordGame, songGame, countryGame, flagGame } from "@/lib/home-games";
import { HOW_TO_PLAY_FAQS, howToPlayFaqJsonLd } from "@/lib/legal/faq";
import { pageMetadata } from "@/lib/legal/metadata";
import { playGames } from "@/lib/play/games";
import { site } from "@/lib/site";

export const metadata = pageMetadata(
  "/how-to-play",
  "How to play",
  `Learn the rules for title guesses, measurement estimates, and yes-or-no logic puzzles on ${site.name}.`,
);

export default function HowToPlayPage() {
  return (
    <>
      <JsonLd data={howToPlayFaqJsonLd()} />
      <StaticPage
        path="/how-to-play"
        title="How to play"
        lead="Read the clue, submit your answer, and check the feedback. The rules below explain when you can retry, reveal an answer, or move on."
        updated={false}
      >
        <h2>Game rules</h2>
        {playGames.map((game) => (
          <section key={game.slug}>
            <h3><Link href={`/${game.slug}`}>{game.name}</Link></h3>
            <p>{game.rule}</p>
          </section>
        ))}
        <section>
          <h3><Link href={`/${colorGame.slug}`}>{colorGame.name}</Link></h3>
          <p>{colorGame.rule}</p>
        </section>

        <section>
          <h3><Link href={`/${songGame.slug}`}>{songGame.name}</Link></h3>
          <p>{songGame.rule}</p>
        </section>

        {[countryGame, flagGame].map(game => <section key={game.slug}>
          <h3><Link href={`/${game.slug}`}>{game.name}</Link></h3><p>{game.rule}</p>
        </section>)}

        <h2>Continuous challenges</h2>
        <section>
          <h3><Link href={`/${passwordGame.slug}`}>{passwordGame.name}</Link></h3>
          <p>{passwordGame.rule}</p>
        </section>
        <section>
          <h3><Link href="/guess-the-word?mode=continuous">Guess the Word · Continuous</Link></h3>
          <p>Edit one word as new clues appear. Every earlier clue must still hold, and the word must fit two meanings. Play as many times as you like.</p>
        </section>

        <h2>Frequently asked questions</h2>
        {HOW_TO_PLAY_FAQS.map((faq) => (
          <section key={faq.question}>
            <h3>{faq.question}</h3>
            <p>{faq.answer}</p>
          </section>
        ))}
      </StaticPage>
    </>
  );
}
