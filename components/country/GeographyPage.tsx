import { randomInt } from "node:crypto";
import { Fredoka, Lilita_One } from "next/font/google";
import Link from "next/link";
import { connection } from "next/server";
import { Brand } from "@/components/Brand";
import { DailyReset } from "@/components/DailyReset";
import { SiteFooter } from "@/components/SiteFooter";
import { dailyDate } from "@/lib/daily";
import { dailyIds, practiceIds, type Kind } from "@/lib/country/game";
import { GeographyPlayer } from "./GeographyPlayer";
import styles from "./GeographyPage.module.css";

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-song-body", display: "swap" });
const lilita = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-song-display", display: "swap" });

export async function GeographyPage({kind,searchParams}:{kind:Kind;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  await connection();
  const params=await searchParams;
  const mode=params.mode==="practice"?"practice":"daily";
  const date=dailyDate();
  const ids=mode==="daily"?dailyIds(kind,date):practiceIds(kind,randomInt(2147483647));
  return <div className={`${styles.page} ${fredoka.variable} ${lilita.variable}`}>
    <header className={styles.header}><Brand className={styles.brand}/><Link href="/#games">All games</Link></header>
    <main className={styles.main}>
      {mode==="daily"&&<DailyReset day={date}/>}
      <GeographyPlayer key={kind+":"+mode+":"+date} kind={kind} mode={mode} date={date} initialIds={ids}/>
      <article className={styles.guide} id="how-to-play">
      {kind==="country"?<>
        <h2>How to play Guess the Country</h2>
        <p>Identify a mystery country by comparing your guesses with its geographic characteristics. The first guess can be any of the 195 countries in the game. Each guess gives you an approximate distance and compass direction toward the mystery country, alongside a map of your attempts.</p>
        <ol><li>Enter a country name and choose it from the suggestions.</li><li>Compare its region, languages, currencies, dominant flag colors, population, area and land-border count. Green means a match or closely matching number, yellow means partial or similar, and gray means different.</li><li>Arrows on numerical clues tell you whether the mystery country has more or less than your guess. Distance is measured between representative geographic points, not the nearest borders.</li><li>Keep guessing or unlock a continent, neighbor, outline, capital or flag clue. Every incorrect guess costs 80 points; optional hints have their own point costs.</li></ol>
        <h2>Daily geography puzzle and practice mode</h2><p>Three new countries are selected each day, from different population brackets. Everyone gets the same daily mix, which refreshes at midnight Beijing time (UTC+8). Practice as often as you want and choose a continent to focus your learning. Each country starts with 1,000 possible points. Revealing the answer earns zero for that round.</p>
      </>:<>
        <h2>How to play Guess the Flag</h2><p>Look at the national flag and identify the country it represents. In multiple-choice mode, the three distractors are selected for having similar dominant flag colors. Pay attention to stripe direction, emblems, proportions and small differences rather than relying only on colors.</p>
        <ol><li>Choose the country or type its name in the written practice modes.</li><li>An incorrect answer removes 200 points. Unlock geography hints if you are stuck, in exchange for some of the current round’s points.</li><li>See the correct flag, country, capital, population and area after each round. Review missed or assisted flags in practice mode to strengthen your recall.</li></ol>
        <h2>Daily flag quiz or unlimited practice?</h2><p>The daily challenge includes seven flags and resets at midnight Beijing time (UTC+8). Unlimited practice offers regional quizzes, three difficulty settings, and five, ten, twenty-five, fifty or all available flags. Difficulty is a choice of answer format, not a claim about how familiar a flag is. The perfect streak counts answers solved without a wrong guess or hint.</p>
      </>}
      <h2>Country and map data</h2><p>The games cover 193 UN member states and two observer states. The independent country database uses <a href="https://github.com/mledoze/countries">Countries</a> (ODbL 1.0; <a href="/country-data/ODbL-LICENSE.txt">license</a>, <a href="/country-data/countries.json">download adapted data</a>), population from the <a href="https://data.worldbank.org/indicator/SP.POP.TOTL">World Bank</a> (2024, CC BY 4.0; Vatican City from its official 2024 resident statistics), public-domain <a href="https://www.naturalearthdata.com/">Natural Earth</a> boundaries and national flag imagery from <a href="https://github.com/hampusborgos/country-flags">Country Flags</a>. Map shapes, representative points, flag palettes and geographic border counts are approximate; the source’s boundary and flag conventions may differ from other datasets. Map boundaries do not express a political position.</p>
      <p>Scores and progress stay in the browser tab. Hints only cost game points, not money.</p>
      <Link href="/#games">Explore more guessing games</Link>
      </article>
    </main><SiteFooter/>
  </div>;
}
