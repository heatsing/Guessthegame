import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countries, countryByCode, dailyIds, practiceIds, compareCountry, distanceAndBearing, flagOptions, hints, matchCountry, newRun, parseRun, potential, resolve, searchCountries, regions } from "../lib/country/game";

assert.equal(countries.length,195);assert.equal(countryByCode.size,195);
assert.equal(new Set(countries.map(c=>c.flag)).size,195);
const shapes=JSON.parse(readFileSync("public/country-data/map.json","utf8")) as {code:string; rings:unknown[][]}[];
for(const c of countries){assert.ok(c.population>0&&c.area>0&&c.colors.length&&c.languages.length&&c.capital.length&&c.currencies.length);assert.ok(shapes.some(shape=>shape.code===c.code&&shape.rings.length));}
for(const kind of ["country","flag"] as const){
  const today=dailyIds(kind,"2026-12-18"),tomorrow=dailyIds(kind,"2026-12-19");
  assert.equal(today.length,kind==="country"?3:7);assert.equal(new Set(today).size,today.length);assert.deepEqual(today,dailyIds(kind,"2026-12-18"));assert.ok(!today.some(code=>tomorrow.includes(code)));
  for(const region of regions){const ids=practiceIds(kind,1234,region,195);assert.ok(ids.length>0);assert.equal(ids.length,new Set(ids).size);assert.ok(ids.every(code=>region==="All countries"||countryByCode.get(code)?.continent===region));}
  const run=newRun(today);assert.equal(potential(kind,run),1000);assert.equal(resolve(kind,run,true).results[0].points,1000);
  const edited={...run,wrong:["USA"],hints:[hints[kind][0].id]};
  assert.equal(potential(kind,edited),kind==="flag"?700:820);
  assert.equal(resolve(kind,edited,false).results[0].points,0);
  assert.deepEqual(parseRun(JSON.stringify(edited),kind,today),edited);assert.equal(parseRun(JSON.stringify(edited),kind,tomorrow),null);
}
assert.equal(matchCountry("Côte d’Ivoire")?.code,"CIV");assert.equal(matchCountry("UK")?.code,"GBR");assert.equal(matchCountry("Vatican")?.code,"VAT");
assert.equal(searchCountries("jap")[0].code,"JPN");assert.equal(searchCountries("jap",["JPN"]).length,0);
const france=countryByCode.get("FRA")!,spain=countryByCode.get("ESP")!;
const comparison=compareCountry(france,spain);assert.equal(comparison.adjacent,true);assert.equal(comparison.region,"near");assert.ok(comparison.distance>500&&comparison.distance<1100);assert.equal(comparison.currency,"match");
assert.equal(distanceAndBearing({lat:0,lon:179},{lat:0,lon:-179}).direction,"E");
assert.equal(distanceAndBearing({lat:0,lon:0},{lat:1,lon:0}).direction,"N");
assert.equal(distanceAndBearing(france,france).distance,0);
for(const c of countries){const options=flagOptions(c,937);assert.equal(options.length,4);assert.equal(new Set(options.map(v=>v.code)).size,4);assert.ok(options.includes(c));}
console.log("195-country data, map coverage, daily rotations, region quizzes, flag distractors, hints, scores and saved sessions passed.");
