"use client";

import { useEffect, useRef, useState } from "react";
import { compareCountry, countryByCode, type Country } from "@/lib/country/game";
import styles from "./GeographyPlayer.module.css";

type Point = [number,number];
type Shape = {code:string; rings:Point[][]};
let mapRequest: Promise<Shape[]> | undefined;
function loadMap() {
  return mapRequest ??= fetch("/country-data/map.json").then(r=>{
    if(!r.ok) throw new Error("Map unavailable");
    return r.json() as Promise<Shape[]>;
  }).catch(e=>{mapRequest=undefined;throw e;});
}
function useMap() {
  const [data,setData]=useState<Shape[]|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let alive=true;
    loadMap().then(v=>{if(alive)setData(v)}).catch(()=>{if(alive)setFailed(true)});
    return ()=>{alive=false};
  },[]);
  return {data,failed};
}
const heat = {hot:"#d9703d",warm:"#e6b840",cool:"#669bce",far:"#887eab"};
export function CountryMap({target,guesses,revealed=false}:{target:Country;guesses:string[];revealed?:boolean}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const {data,failed}=useMap();
  useEffect(()=>{
    if(!data||!ref.current)return;
    const ctx=ref.current.getContext("2d");
    if(!ctx)return;
    const w=ref.current.width,h=ref.current.height;
    const xy=(lon:number,lat:number):Point=>[(lon+180)/360*w,(84-lat)/144*h];
    ctx.clearRect(0,0,w,h);ctx.fillStyle="#e0eff5";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="#cbdfe6";ctx.lineWidth=1;
    for(let lon=-150;lon<=150;lon+=30){const [x]=xy(lon,0);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let lat=-60;lat<=60;lat+=30){const [,y]=xy(0,lat);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    const guessed=new Map(guesses.flatMap(code=>{const c=countryByCode.get(code);return c?[[code,compareCountry(c,target)] as const]:[]}));
    for(const shape of data){
      ctx.fillStyle=revealed&&shape.code===target.code?"#61bc89":guessed.has(shape.code)?heat[guessed.get(shape.code)!.proximity]:"#f8f5df";
      ctx.strokeStyle="#9cacba";ctx.lineWidth=.8;
      for(const ring of shape.rings){
        ctx.beginPath();
        ring.forEach(([lon,lat],i)=>{const [x,y]=xy(lon,lat);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
        ctx.closePath();ctx.fill();ctx.stroke();
      }
    }
    for(const code of guesses){
      const c=countryByCode.get(code);const g=guessed.get(code);
      if(!c||!g)continue;
      const [x,y]=xy(c.lon,c.lat);
      ctx.beginPath();ctx.arc(x,y,code===guesses.at(-1)?7:5,0,Math.PI*2);
      ctx.fillStyle=heat[g.proximity];ctx.fill();ctx.lineWidth=2;ctx.strokeStyle="#392b4d";ctx.stroke();
      if(!revealed&&code===guesses.at(-1)){
        const a=(g.bearing-90)*Math.PI/180;const endX=x+Math.cos(a)*33,endY=y+Math.sin(a)*33;
        ctx.strokeStyle="#352344";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);
        ctx.lineTo(endX-Math.cos(a-.55)*10,endY-Math.sin(a-.55)*10);ctx.moveTo(endX,endY);ctx.lineTo(endX-Math.cos(a+.55)*10,endY-Math.sin(a+.55)*10);ctx.stroke();
      }
    }
    if(revealed){const [x,y]=xy(target.lon,target.lat);ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fillStyle="#248c5f";ctx.fill();ctx.lineWidth=3;ctx.strokeStyle="white";ctx.stroke();}
  },[data,target,guesses,revealed]);
  return <div className={styles.map}><canvas ref={ref} width={840} height={340} role="img" aria-label={revealed?`Map marking ${target.name}`:"World map with markers for submitted guesses and a direction arrow after each guess"}/>{!data&&<span className={styles.mapMessage}>{failed?"Map unavailable. Text clues still work.":"Loading world map…"}</span>}<div className={styles.mapLegend}><span>Guess distance:</span>{Object.entries(heat).map(([key,value])=><span key={key}><i style={{background:value}}/>{key}</span>)}{revealed&&<span><i style={{background:"#248c5f"}}/>Answer</span>}</div></div>;
}
export function CountryOutline({country}:{country:Country}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const {data,failed}=useMap();
  useEffect(()=>{
    if(!data||!ref.current)return;
    const ctx=ref.current.getContext("2d");if(!ctx)return;
    const w=ref.current.width,h=ref.current.height;
    ctx.clearRect(0,0,w,h);
    const rings=data.filter(s=>s.code===country.code).flatMap(s=>s.rings).map(ring=>ring.map(([lon,lat]):Point=>[(((lon-country.lon+540)%360)-180)*Math.cos(country.lat*Math.PI/180),-lat]));
    if(!rings.length)return;
    // Prefer the main geographic shape over small remote territories.
    const area=(ring:Point[])=>Math.abs(ring.reduce((sum,p,i)=>{const q=ring[(i+1)%ring.length];return sum+p[0]*q[1]-p[1]*q[0]},0));
    rings.sort((a,b)=>area(b)-area(a));
    const main=rings[0];
    const mx=main.reduce((s,p)=>s+p[0],0)/main.length,my=main.reduce((s,p)=>s+p[1],0)/main.length;
    const radius=Math.max(2,...main.map(p=>Math.hypot(p[0]-mx,p[1]-my)));
    const visible=rings.filter(r=>r===main||r.some(p=>Math.hypot(p[0]-mx,p[1]-my)<radius*2));
    const points=visible.flat();
    const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));
    const scale=Math.min((w-24)/Math.max(.01,maxX-minX),(h-24)/Math.max(.01,maxY-minY));
    ctx.fillStyle="#7254a5";ctx.strokeStyle="#452e67";ctx.lineWidth=1.5;
    for(const ring of visible){ctx.beginPath();ring.forEach(([x,y],i)=>{const a=w/2+(x-(maxX+minX)/2)*scale,b=h/2+(y-(maxY+minY)/2)*scale;if(i===0)ctx.moveTo(a,b);else ctx.lineTo(a,b)});ctx.closePath();ctx.fill();ctx.stroke();}
  },[data,country]);
  return <div className={styles.outline}><canvas ref={ref} width={240} height={145} role="img" aria-label="Simplified land outline of the mystery country"/>{!data&&<small>{failed?"Outline unavailable":"Loading outline…"}</small>}</div>;
}
