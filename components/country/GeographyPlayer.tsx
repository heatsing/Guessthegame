"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { compareCountry, countryByCode, flagOptions, formatNumber, hints, matchCountry, maxScore, newRun, parseRun, penalty, potential, practiceIds, regionPool, regions, resolve, searchCountries, type Country, type Difficulty, type Kind, type Region, type Result, type Status } from "@/lib/country/game";
import { CountryMap, CountryOutline } from "./CountryMap";
import { CountryFlag } from "./CountryFlag";
import styles from "./GeographyPlayer.module.css";

const colorHex:Record<string,string>={Black:"#24242a",White:"#fff",Gray:"#aaa",Red:"#db4143",Orange:"#e88a37",Yellow:"#f1cd39",Green:"#39975f",Blue:"#3b7cce",Purple:"#9259a5",Brown:"#83563a"};
const statusLabels={match:"Match",near:"Close",different:"Different"};
const compass:Record<string,string>={N:"↑",NE:"↗",E:"→",SE:"↘",S:"↓",SW:"↙",W:"←",NW:"↖"};

function Tile({label,value,status,detail}:{label:string;value:React.ReactNode;status:Status;detail?:string}){
  return <div className={styles.tile} data-status={status}><small>{label}</small><strong>{value}</strong><span>{detail||statusLabels[status]}</span></div>;
}
function GuessCard({guess,target}:{guess:Country;target:Country}){
  const c=compareCountry(guess,target);
  return <div className={styles.guessCard}>
    <div className={styles.guessHead}><div><CountryFlag country={guess} width={44}/><strong>{guess.name}</strong></div><span className={styles.distance} data-heat={c.proximity}>{c.distance.toLocaleString("en-US")} km <b>{compass[c.direction]} {c.direction}</b>{c.adjacent&&" · Neighbor"}</span></div>
    <div className={styles.tiles}>
      <Tile label="Region" value={guess.continent} status={c.region} detail={c.region==="match"?guess.subregion:undefined}/>
      <Tile label="Languages" value={guess.languages.join(", ")||"None listed"} status={c.language}/>
      <Tile label="Currency" value={guess.currencies.join(", ")||"None listed"} status={c.currency}/>
      <Tile label="Flag colors" value={<span className={styles.swatches}>{guess.colors.map(color=><i key={color} title={color} aria-label={color} style={{background:colorHex[color]}}/> )}</span>} status={c.colors}/>
      <Tile label="Population" value={formatNumber(guess.population)+" "+c.population.arrow} status={c.population.status} detail={c.population.detail}/>
      <Tile label="Land borders" value={guess.borders.length+" "+c.borders.arrow} status={c.borders.status} detail={c.borders.detail}/>
      <Tile label="Area (km²)" value={formatNumber(guess.area)+" "+c.area.arrow} status={c.area.status} detail={c.area.detail}/>
    </div>
  </div>;
}
function HintValue({id,country}:{id:string;country:Country}){
  switch(id){
    case "region":return <strong>{country.continent}</strong>;
    case "capital":return <strong>{country.capital.join(", ")||"No official capital listed"}</strong>;
    case "neighbor":return <strong>{country.borderNames[0] || "No land borders"}</strong>;
    case "outline":return <CountryOutline country={country}/>;
    case "flag":return <CountryFlag country={country} mystery width={130}/>;
    default:return null;
  }
}
function CountryFacts({country}:{country:Country}){
  return <div className={styles.facts}><span><small>Capital</small><strong>{country.capital.join(", ")||"None listed"}</strong></span><span><small>Region</small><strong>{country.subregion}</strong></span><span><small>Population (2024)</small><strong>{formatNumber(country.population)}</strong></span><span><small>Area</small><strong>{formatNumber(country.area)} km²</strong></span><span><small>Languages</small><strong>{country.languages.join(", ")}</strong></span><span><small>Currencies</small><strong>{country.currencies.join(", ")}</strong></span></div>;
}
function seed(){return crypto.getRandomValues(new Uint32Array(1))[0]||1;}

export function GeographyPlayer({kind,date,mode,initialIds}:{kind:Kind;date:string;mode:"daily"|"practice";initialIds:string[]}){
  const isFlag=kind==="flag";
  const title=isFlag?"Guess the Flag":"Guess the Country";
  const path=isFlag?"/guess-the-flag":"/guess-the-country";
  const storage=path+":v1:"+mode+(mode==="daily"?":"+date:"");
  const firstIds=useRef(initialIds);
  const [run,setRun]=useState(()=>newRun(initialIds));
  const [region,setRegion]=useState<Region>("All countries");
  const [difficulty,setDifficulty]=useState<Difficulty>("choice");
  const [count,setCount]=useState(isFlag?10:3);
  const [ready,setReady]=useState(false);
  const [revealed,setRevealed]=useState<Result|null>(null);
  const [query,setQuery]=useState("");
  const [option,setOption]=useState(-1);
  const [feedback,setFeedback]=useState("");
  const [shared,setShared]=useState("");
  const resultRef=useRef<HTMLDivElement>(null);
  const inputRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      try{
        const saved=parseRun(sessionStorage.getItem(storage)||"",kind,mode==="daily"?firstIds.current:undefined);
        if(saved){setRun(saved);setRegion(saved.region);setDifficulty(saved.difficulty);setCount(saved.ids.length);}
      }catch{}
      setReady(true);
    },0);
    return ()=>window.clearTimeout(timer);
  },[storage,kind,mode]);
  useEffect(()=>{if(ready)try{sessionStorage.setItem(storage,JSON.stringify(run));}catch{}},[ready,run,storage]);
  const gameCountry=countryByCode.get(run.ids[run.results.length]);
  const shownCountry=revealed?countryByCode.get(revealed.code):gameCountry;
  const finished=!revealed&&run.results.length===run.ids.length;
  useEffect(()=>{if(revealed||finished)resultRef.current?.focus()},[revealed,finished]);
  const round=Math.min(run.ids.length,revealed?run.results.length:run.results.length+1);
  const points=run.results.reduce((sum,r)=>sum+r.points,0);
  const available=potential(kind,run);
  const wrong=run.wrong;
  const suggest=(!isFlag||run.difficulty==="search")?searchCountries(query,wrong):[];
  const choices=gameCountry&&isFlag&&run.difficulty==="choice"?flagOptions(gameCountry,gameCountry.flag*2654435761+run.ids.length):[];
  const mistakes=run.results.filter(r=>!r.solved||r.wrong>0||r.hints>0).map(r=>r.code);
  let streak=0,best=0;
  for(const r of run.results){streak=r.solved&&r.wrong===0&&r.hints===0?streak+1:0;best=Math.max(best,streak)}
  function resetInput(){setQuery("");setOption(-1);setFeedback("");setShared("");}
  function submit(country:Country){
    if(!ready||!gameCountry||revealed||finished)return;
    if(wrong.includes(country.code)){setFeedback("You already tried that country.");return;}
    if(country.code===gameCountry.code){const updated=resolve(kind,run,true);setRun(updated);setRevealed(updated.results.at(-1)!);resetInput();}
    else{setRun({...run,wrong:[...wrong,country.code]});setQuery("");setOption(-1);setFeedback(isFlag?`Not ${country.name}. Try again (−${penalty.flag} points).`:`${country.name} added to your map. Compare its clues below.`);}
  }
  function typed(e:FormEvent){e.preventDefault();const selected=option>=0?suggest[option]:undefined;const c=selected??matchCountry(query)??(suggest.length===1?suggest[0]:undefined);if(c)submit(c);else setFeedback("Enter a recognized country name.");}
  function skip(){const updated=resolve(kind,run,false);if(updated===run)return;setRun(updated);setRevealed(updated.results.at(-1)!);resetInput();}
  function next(){setRevealed(null);resetInput();window.setTimeout(()=>inputRef.current?.focus(),0);}
  function restart(review=false){
    const ids=review?mistakes:practiceIds(kind,seed(),region,count===195?regionPool(region).length:count);
    if(!ids.length)return;
    setRun(newRun(ids,review?run.region:region,isFlag?difficulty:"choice"));setRevealed(null);resetInput();
  }
  async function share(){
    const txt=`${title} ${mode==="daily"?date:"Practice"}\n${run.results.map(r=>r.solved?(r.wrong===0&&r.hints===0?"🟩":"🟨"):"⬜").join("")}\n${points.toLocaleString()} / ${(run.ids.length*maxScore).toLocaleString()} points\nhttps://guessthegame.net${path}`;
    try{await navigator.clipboard.writeText(txt);setShared("Score copied!");}catch{setShared("Clipboard unavailable.");}
  }
  return <section className={styles.game} aria-label={title}>
    <div className={styles.titleRow}><div><h1>{title}</h1><p>{isFlag?"One flag. Which country flies it?":"Guess a mystery country using geographic clues."}</p></div><div className={styles.mode}><Link href={path} className={mode==="daily"?styles.active:""} aria-current={mode==="daily"?"page":undefined}>Daily</Link><Link href={path+"?mode=practice"} className={mode==="practice"?styles.active:""} aria-current={mode==="practice"?"page":undefined}>Practice</Link></div></div>
    {mode==="practice"&&<div className={styles.settings}>
      <label>Region<select value={region} onChange={e=>setRegion(e.target.value as Region)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label>
      {isFlag&&<><label>Difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value as Difficulty)}><option value="choice">Multiple choice</option><option value="search">Type + suggestions</option><option value="recall">No suggestions</option></select></label><label>Quiz size<select value={[5,10,25,50,195].includes(count)?count:195} onChange={e=>setCount(Number(e.target.value))}><option value={5}>5</option><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option><option value={195}>All ({regionPool(region).length})</option></select></label></>}
      <button className={styles.secondary} disabled={!ready} onClick={()=>restart()}>New quiz</button>
    </div>}
    <div className={styles.progressRow}><span>{mode==="daily"?date:"Practice"} · {finished?"Complete":`Round ${round} of ${run.ids.length}`}</span><span><strong>{points.toLocaleString()}</strong> / {(run.ids.length*1000).toLocaleString()} pts {isFlag&&streak>0&&<span className={styles.streak}> · 🔥 {streak}</span>}</span></div>
    <div className={styles.progress} role="progressbar" aria-label="Quiz progress" aria-valuenow={run.results.length} aria-valuemin={0} aria-valuemax={run.ids.length}>{run.ids.map((id,i)=><span key={id} className={i<run.results.length?(run.results[i].solved?styles.solved:styles.missed):i===run.results.length?styles.current:""}/>)}</div>
    {finished?<div className={styles.finish} tabIndex={-1} ref={resultRef}>
      <span className={styles.medal} aria-hidden="true">{points>=run.ids.length*800?"🏆":"🌍"}</span><h2>{mode==="daily"?"Daily challenge complete!":"Quiz complete!"}</h2><div className={styles.finalScore}>{points.toLocaleString()} <small>/ {(run.ids.length*1000).toLocaleString()} pts</small></div><p>{run.results.filter(r=>r.solved).length} of {run.ids.length} correct{isFlag?` · Best perfect streak: ${best}`:""}</p>
      <div className={styles.review}>{run.results.map(r=>{const c=countryByCode.get(r.code)!;return <div key={r.code}><CountryFlag country={c} width={40}/><strong>{c.name}</strong><span>{r.solved?r.points+" pts":"Skipped"}</span></div>})}</div>
      <div className={styles.actions}><button className={styles.primary} onClick={share}>Copy score</button>{mode==="practice"?<><button className={styles.secondary} onClick={()=>restart()}>Play again</button>{isFlag&&mistakes.length>0&&<button className={styles.secondary} onClick={()=>restart(true)}>Review {mistakes.length} missed flags</button>}</>:<Link className={styles.secondary} href={path+"?mode=practice"}>Play unlimited</Link>}</div>{shared&&<p role="status">{shared}</p>}
    </div>:shownCountry&&<div className={styles.playPanel}>
      {isFlag?<div className={styles.flagStage}><div className={styles.flagFrame}><CountryFlag country={shownCountry} mystery={!revealed} width={280}/></div>{!revealed&&<p>Identify this national flag</p>}</div>:<CountryMap target={shownCountry} guesses={revealed?revealed.guesses:wrong} revealed={!!revealed}/>}
      {revealed?<div className={styles.result} tabIndex={-1} ref={resultRef}><div className={styles.resultHeading}><CountryFlag country={shownCountry} width={76}/><div><p>{revealed.solved?"Correct!":"The answer was…"}</p><h2>{shownCountry.name}</h2></div><strong>+{revealed.points} pts</strong></div><CountryFacts country={shownCountry}/><button className={styles.primary} onClick={next}>{run.results.length===run.ids.length?"View results":"Next round"} →</button></div>:<>
        <div className={styles.turnHead}><strong>{available} points available</strong><span>{wrong.length} {wrong.length===1?"guess":"guesses"} · −{penalty[kind]} per wrong answer</span></div>
        {choices.length>0?<div className={styles.options}>{choices.map(c=><button key={c.code} disabled={!ready||wrong.includes(c.code)} onClick={()=>submit(c)}>{c.name}{wrong.includes(c.code)?" ✕":""}</button>)}</div>:<form className={styles.search} onSubmit={typed}>
          <div className={styles.inputWrap}><input ref={inputRef} value={query} onChange={e=>{setQuery(e.target.value);setOption(-1);setFeedback("")}} placeholder="Type a country name…" aria-label="Country name" autoComplete="off" disabled={!ready} onKeyDown={e=>{if(e.key==="ArrowDown"&&suggest.length){e.preventDefault();setOption(i=>(i+1)%suggest.length)}else if(e.key==="ArrowUp"&&suggest.length){e.preventDefault();setOption(i=>(i-1+suggest.length)%suggest.length)}else if(e.key==="Escape"){setQuery("");setOption(-1)}}}/>
          {suggest.length>0&&<ul className={styles.suggestions} aria-label="Country suggestions">{suggest.map((c,i)=><li key={c.code}><button type="button" data-focus={i===option} onClick={()=>submit(c)}>{!isFlag&&<CountryFlag country={c} width={30}/>}<span>{c.name}</span></button></li>)}</ul>}</div><button className={styles.primary} disabled={!query.trim()||!ready}>Guess</button>
        </form>}
        {feedback&&<p className={styles.feedback} role="status">{feedback}</p>}
        <div className={styles.hints}><div className={styles.hintHead}><strong>Need a clue?</strong><button type="button" className={styles.textButton} onClick={skip} disabled={!ready}>Reveal answer</button></div><div className={styles.hintButtons}>{hints[kind].map(h=><button type="button" key={h.id} onClick={()=>setRun({...run,hints:[...run.hints,h.id]})} disabled={!ready||run.hints.includes(h.id)}>{h.name}<small>{run.hints.includes(h.id)?"Unlocked":"−"+h.cost+" pts"}</small></button>)}</div>
          {!!run.hints.length&&<div className={styles.unlocked}>{hints[kind].filter(h=>run.hints.includes(h.id)).map(h=><div key={h.id}><small>{h.name}</small><HintValue id={h.id} country={shownCountry}/></div>)}</div>}
        </div>
      </>}
    </div>}
    {!isFlag&&!revealed&&!finished&&gameCountry&&wrong.length>0&&<section className={styles.history}><div className={styles.historyHead}><h2>Guess history</h2><div><span data-status="match">Match</span><span data-status="near">Close</span><span data-status="different">Different</span></div></div>{[...wrong].reverse().map(code=><GuessCard key={code} guess={countryByCode.get(code)!} target={gameCountry}/>)}</section>}
    {isFlag&&!revealed&&!finished&&wrong.length>0&&<p className={styles.tried}>Tried: {wrong.map(code=>countryByCode.get(code)!.name).join(" · ")}</p>}
    <div className={styles.other}><Link href={isFlag?"/guess-the-country":"/guess-the-flag"}>{isFlag?"Try Guess the Country":"Try Guess the Flag"} →</Link></div>
  </section>;
}
