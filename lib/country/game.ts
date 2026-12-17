import raw from "@/public/country-data/countries.json";

export type Country = (typeof raw)[number];
export const countries: Country[] = raw;
export const countryByCode = new Map(countries.map(c => [c.code, c]));
export const regions = ["All countries", "Africa", "Asia", "Europe", "North America", "Oceania", "South America"] as const;
export type Region = (typeof regions)[number];
export type Kind = "country" | "flag";
export type Difficulty = "choice" | "search" | "recall";
export const maxScore = 1000;
export const penalty = { country: 80, flag: 200 };
export const hints = {
  country: [
    { id: "region", name: "Continent", cost: 100 },
    { id: "neighbor", name: "Land neighbor", cost: 150 },
    { id: "outline", name: "Land outline", cost: 220 },
    { id: "capital", name: "Capital city", cost: 300 },
    { id: "flag", name: "National flag", cost: 250 },
  ],
  flag: [
    { id: "region", name: "Continent", cost: 100 },
    { id: "outline", name: "Land outline", cost: 220 },
    { id: "capital", name: "Capital city", cost: 300 },
  ],
} as const;

export const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function matchCountry(query: string): Country | undefined {
  const q = normalize(query);
  if (!q) return;
  const exact = countries.filter(c => [c.name, c.code, ...c.aliases].some(v => normalize(v) === q));
  return exact.length === 1 ? exact[0] : undefined;
}
export function searchCountries(query: string, excluded: string[] = [], limit = 8): Country[] {
  const q = normalize(query);
  if (!q) return [];
  return countries.filter(c => !excluded.includes(c.code)).map(c => {
    const variants = [c.name, c.code, ...c.aliases].map(normalize);
    return { c, rank: variants.includes(q) ? 0 : normalize(c.name).startsWith(q) ? 1 : variants.some(v => v.startsWith(q)) ? 2 : q.length > 1 && variants.some(v => v.includes(q)) ? 3 : 4 };
  }).filter(x => x.rank < 4).sort((a,b) => a.rank - b.rank).slice(0, limit).map(x => x.c);
}

function shuffled<T>(pool: readonly T[], seed: number): T[] {
  let state = seed >>> 0 || 1;
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    const j = (state >>> 0) % (i + 1);
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}
const tiers = [
  countries.filter(c => c.population >= 25000000),
  countries.filter(c => c.population >= 2000000 && c.population < 25000000),
  countries.filter(c => c.population < 2000000),
];
export function dailyIds(kind: Kind, date: string): string[] {
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  const n = kind === "country" ? 3 : 7;
  const seed = kind === "country" ? 7919 : 21193;
  // Fixed shuffled deck per tier; each daily rotation avoids repeating yesterday.
  const decks = tiers.map((tier,i) => shuffled(tier, seed + i * 3571));
  return Array.from({length:n}, (_,i) => {
    const tier = i % 3;
    const deck = decks[tier];
    const slots = Math.floor((n + 2 - tier) / 3);
    return deck[((day * slots + Math.floor(i / 3)) % deck.length + deck.length) % deck.length].code;
  });
}
export function regionPool(region: Region) {
  return countries.filter(c => region === "All countries" || c.continent === region);
}
export function practiceIds(kind: Kind, seed: number, region: Region = "All countries", count = kind === "country" ? 3 : 10): string[] {
  return shuffled(regionPool(region), seed).slice(0, Math.min(count, regionPool(region).length)).map(c=>c.code);
}

const radians = (d: number) => d * Math.PI / 180;
export function distanceAndBearing(from: Pick<Country,"lat"|"lon">, to: Pick<Country,"lat"|"lon">) {
  const a = radians(from.lat), b = radians(to.lat);
  const dLat = b-a, dLon = radians(to.lon-from.lon);
  const h = Math.sin(dLat/2)**2 + Math.cos(a)*Math.cos(b)*Math.sin(dLon/2)**2;
  const distance = 6371 * 2 * Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
  const bearing = (Math.atan2(Math.sin(dLon)*Math.cos(b), Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(dLon))*180/Math.PI+360)%360;
  return { distance:Math.round(distance), bearing, direction: ["N","NE","E","SE","S","SW","W","NW"][Math.round(bearing/45)%8] };
}
export type Status = "match"|"near"|"different";
export function setStatus(a: string[], b: string[]): Status {
  if (a.length === b.length && a.every(v=>b.includes(v))) return "match";
  return a.some(v=>b.includes(v)) ? "near" : "different";
}
export function compareNumber(a: number, b: number, count = false) {
  const diff = Math.abs(a-b);
  const status: Status = count ? (diff===0 ? "match" : diff<=2 ? "near" : "different") :
    (diff/Math.max(a,b,1)<=.15 ? "match" : diff/Math.max(a,b,1)<=.5 ? "near" : "different");
  return {status, arrow: b > a ? "↑" : b < a ? "↓" : "=", detail: b > a ? "Target higher" : b < a ? "Target lower" : "Equal"};
}
export function compareCountry(guess: Country, target: Country) {
  const geo = distanceAndBearing(guess,target);
  const proximity: "hot" | "warm" | "cool" | "far" = geo.distance <= 500 ? "hot" : geo.distance <= 2000 ? "warm" : geo.distance <= 5000 ? "cool" : "far";
  return { ...geo, proximity,
    adjacent: guess.borders.includes(target.code) || target.borders.includes(guess.code),
    region: (guess.continent === target.continent ? (guess.subregion === target.subregion ? "match" : "near") : "different") as Status,
    language: setStatus(guess.languages,target.languages),
    currency: setStatus(guess.currencies,target.currencies),
    colors: setStatus(guess.colors,target.colors),
    population: compareNumber(guess.population,target.population),
    area: compareNumber(guess.area,target.area),
    borders: compareNumber(guess.borders.length,target.borders.length,true),
  };
}
export function flagOptions(target: Country, salt: number): Country[] {
  // Prefer distractors sharing dominant colors; then shuffle all choices.
  const ranked = shuffled(countries.filter(c=>c.code !== target.code), salt).sort((a,b) => {
    const similarity = (c: Country) => c.colors.filter(v=>target.colors.includes(v)).length / new Set([...c.colors,...target.colors]).size;
    return similarity(b)-similarity(a);
  });
  return shuffled([target, ...ranked.slice(0,3)], salt ^ 0x37445);
}
export type Result = { code: string; solved: boolean; points: number; wrong: number; hints: number; guesses: string[] };
export type Run = { ids: string[]; results: Result[]; wrong: string[]; hints: string[]; region: Region; difficulty: Difficulty };
export function newRun(ids:string[], region: Region = "All countries", difficulty: Difficulty = "choice"):Run {
  return {ids, results:[], wrong:[], hints:[], region, difficulty};
}
export function potential(kind:Kind, run:Run) {
  return Math.max(0,maxScore - run.wrong.length * penalty[kind] - hints[kind].filter(h=>run.hints.includes(h.id)).reduce((sum,h)=>sum+h.cost,0));
}
export function resolve(kind:Kind, run:Run, solved:boolean):Run {
  const code=run.ids[run.results.length];
  if (!code) return run;
  return {...run, results:[...run.results,{code,solved,points:solved?potential(kind,run):0,wrong:run.wrong.length,hints:run.hints.length,guesses:[...run.wrong]}],wrong:[],hints:[]};
}
export function parseRun(value:string,kind:Kind,expected?:string[]):Run|null {
  try {
    const r=JSON.parse(value) as Run;
    const validCodes=(xs:unknown):xs is string[] => Array.isArray(xs) && xs.every(x=>typeof x==="string"&&countryByCode.has(x)) && new Set(xs).size===xs.length;
    if (!validCodes(r.ids) || !r.ids.length || r.ids.length>195 || (expected && r.ids.join()!==expected.join()) ||
      !regions.includes(r.region) || !["choice","search","recall"].includes(r.difficulty) ||
      !Array.isArray(r.results) || r.results.length>r.ids.length || !validCodes(r.wrong) || !Array.isArray(r.hints) ||
      new Set(r.hints).size!==r.hints.length || r.hints.some(h=>!hints[kind].some(v=>v.id===h)) ||
      r.results.some((v,i)=>v.code!==r.ids[i] || typeof v.solved!=="boolean" || !Number.isInteger(v.points) || v.points<0 || v.points>maxScore || !validCodes(v.guesses) || v.wrong!==v.guesses.length || !Number.isInteger(v.hints))) return null;
    return r;
  } catch {return null;}
}
export const formatNumber = (n:number) => new Intl.NumberFormat("en",{notation:n>=100000?"compact":"standard", maximumFractionDigits:1}).format(n);
