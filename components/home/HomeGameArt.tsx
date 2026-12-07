"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { MunchMonster, type MunchReaction } from "@/components/play/MunchMonster";

import { Pip } from "./Pip";
import { observeArtVisibility } from "./useArtVisibility";
import styles from "./HomeGameArt.module.css";

const ink = "#302045";

function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <path d="M0-10Q1 0 9 0 1 2 0 10-1 2-9 0-1 0 0-10Z" fill="#ffdf65" stroke={ink} strokeWidth="1.7" transform={`translate(${x} ${y}) scale(${size})`} />;
}

function MovieArt() {
  return (
    <>
      <ellipse cx="133" cy="120" fill="#7042a8" opacity=".14" rx="78" ry="8" />
      <g className={styles.twinkles}><Spark x={51} y={34} /><Spark x={32} y={49} size={0.61} /></g>
      <path d="M39 100c-20 5-19 16-13 14 10-3 14-22 39-48m-14 1 14-1-5 12" fill="none" stroke="#a878ed" strokeWidth="2.4" strokeDasharray="4 4" />
      <g className={styles.movieCookie} stroke={ink} strokeWidth="2.6">
        <path d="M205 21q2-8 11-8 5-5 13 0 8-1 12 6 8 7 3 15 0 10-10 12-8 5-18 0-11-2-13-11-3-7 2-14Z" fill="#ffc66a" />
        <path d="M210 25q1-5 8-7" fill="none" stroke="#ffebb0" strokeWidth="3.3" />
        <path d="M214 29h.1m12-7h.1m-2 12h.1m11-4h.1m-20 9h.1m15 2h.1" stroke="#804839" strokeWidth="4.5" />
        <path d="M246 17l5-6m1 13 8-3" fill="none" stroke="#bc763f" strokeWidth="2.9" />
      </g>
      <g className={styles.clapper} stroke={ink} strokeWidth="3.2">
        <path d="M231 82h61v35q0 4-4 4h-53q-4 0-4-4Z" fill="#55476d" />
        <path d="M231 82h61v12h-61Z" fill="#f9f1fc" />
        <path d="m230 78-3-10 59-18 4 10Z" fill="#f9f1fc" />
        <path d="m238 82 8 12m8-12 8 12m8-12 8 12m-43-28 11 8m5-13 11 8m5-13 10 8" stroke="#625472" strokeWidth="5.4" />
        <path d="m252 100 18 8-18 9Z" fill="#fff9ee" stroke="none" />
      </g>
    </>
  );
}

function BookArt() {
  return (
    <>
      <ellipse cx="162" cy="120" fill="#a65269" opacity=".17" rx="118" ry="8" />
      <g className={styles.twinkles}><Spark x={52} y={51} /><Spark x={275} y={53} size={0.87} /><Spark x={75} y={29} size={0.57} /></g>
      <g className={styles.rabbit} stroke={ink} strokeWidth="2.9">
        <g className={styles.rabbitEars}>
          <path d="M143 58c-19-12-21-49-9-50 11-1 14 23 18 36 2-20 13-37 22-34 11 4 1 34-8 48" fill="#fff8ee" />
          <path d="M140 45q-8-18-5-29 7 1 11 28m12 1q6-20 14-27 0 13-9 28" fill="#f49ab3" stroke="none" />
        </g>
        <path d="M124 65c1-19 13-30 30-30 19 0 31 12 32 29 1 14-12 25-29 25-20 0-33-8-33-24Z" fill="#fff8ee" />
        <path d="M143 59v2m23-2v2" strokeWidth="4.6" />
        <path d="M150 65q4 3 8 0m-4 2q-4 6-8 2m8-2q3 5 8 2" fill="none" strokeWidth="2.1" />
        <path d="M135 67h2m35 0h2" stroke="#f394ab" strokeWidth="4.4" />
      </g>
      <g stroke={ink} strokeWidth="3.5">
        <path d="M52 70q64-5 105 18 48-25 104-16l19 42q-63-2-121 15-61-16-123-13Z" fill="#ed7d96" />
        <path d="M58 68q57-1 99 22 53-27 100-21l14 39q-57 3-114 14-61-16-111-15Z" fill="#f4c789" />
        <path d="M63 61q45 0 94 27v31q-65-22-105-18Z" fill="#fff4d7" />
        <path d="M157 88q44-27 95-27l12 39q-48 3-107 19Z" fill="#fff4d7" />
        <path d="m102 100 12 3-5 22-5-6-7 3Z" fill="#e86f8a" strokeWidth="2.6" />
        <path d="M73 76q31 1 67 15m-70-7q35 0 73 15m-77-6q32 1 67 13m44-15q39-15 65-14m-67 22q40-14 72-15m-66 23q36-12 67-13" fill="none" stroke="#cd9d70" strokeWidth="2.3" />
        <path d="M124 78q-9-1-8-8 1-6 7-6 6 0 8 6 2 6-7 8Zm62 0q9-1 8-8-1-6-7-6-6 0-8 6-2 6 7 8Z" fill="#fff8ee" strokeWidth="2.7" />
      </g>
      <g className={styles.bookPage} stroke={ink} strokeWidth="2.5">
        <path d="M208 35q12-18 28-24 15 1 30 9-12 7-19 24-20-10-39-9Z" fill="#fff3d7" />
        <path d="M224 30q11 0 22 5" fill="none" stroke="#d4a677" strokeWidth="2.2" />
      </g>
      <g className={styles.bookFlip} stroke={ink} strokeWidth="2.6">
        <path d="M157 89q24-28 82-30-12 14-3 39-37-3-79 17Z" fill="#fff7dd" />
        <path d="M168 87q23-12 49-15m-49 23q23-12 51-15m-51 23q27-12 52-15" fill="none" stroke="#cf9e73" strokeWidth="2" />
      </g>
    </>
  );
}

const balloons = [
  { letter: "W", x: 64, y: 58, color: "#f98fb2" },
  { letter: "O", x: 124, y: 42, color: "#ffcf57" },
  { letter: "R", x: 184, y: 63, color: "#a382ee" },
  { letter: "D", x: 249, y: 46, color: "#4dd5aa" },
] as const;

function WordArt() {
  return (
    <>
      <g fill="#fbfdff" stroke="#9bcde6" strokeWidth="1.7">
        <path d="M18 107c0-6 7-9 12-8 4-10 15-8 19 0 7-1 11 5 7 10H23q-5 0-5-2Z" />
        <path d="M158 20c1-7 8-9 13-6 5-10 17-7 20 4 8 0 12 9 5 11h-34q-9-1-4-9Z" />
        <path d="M258 101q1-7 10-8c2-9 16-11 22-2q9 0 11 9 0 5-5 6h-32q-8-1-6-5Z" />
      </g>
      {balloons.map(({ letter, x, y, color }, index) => (
        <g transform={`translate(${x} ${y})`} key={letter} style={{
          "--balloon-delay": `${index * -320}ms`,
          "--pop-delay": `${index * 175}ms`,
        } as CSSProperties}>
          <g className={styles.balloon}>
            <path d="M0 27c10 14-10 19-1 31" fill="none" stroke={ink} strokeWidth="2.2" />
            <path d="m0 23 5 8H-5Z" fill={color} stroke={ink} strokeWidth="2.3" />
            <ellipse className={styles.balloonBody} cx="0" cy="0" rx="25" ry="26" fill={color} stroke={ink} strokeWidth="2.9" />
            <path d="M-17-9q1-7 8-10m-7 17h.1" fill="none" stroke="#fff" opacity=".76" strokeWidth="3.8" />
            <text className={styles.balloonLabel} dominantBaseline="central" fill={ink} textAnchor="middle" x="0" y="1">{letter}</text>
          </g>
          <g className={styles.popBurst} fill="none" stroke={color} strokeWidth="4.2">
            <path d="M0-27v-11m18 18 10-8m-1 27h11m-19 21 9 9M0 27v11m-21-19-9 9m3-29h-11m17-19-9-8" />
          </g>
        </g>
      ))}
    </>
  );
}

function PlantArt() {
  return (
    <>
      <ellipse cx="135" cy="120" fill="#40875c" opacity=".23" rx="78" ry="9" />
      <g className={styles.twinkles}><Spark x={59} y={32} /><Spark x={43} y={53} size={0.63} /><Spark x={230} y={86} size={0.69} /></g>
      <g className={styles.sprout} fill="#71d77d" stroke={ink} strokeWidth="3.3">
        <path d="M136 84q2-27 2-48" fill="none" />
        <path d="M135 68q-31 4-48-27c27-6 44 4 48 27Zm3 5c4-25 20-34 39-33-8 22-21 34-39 33Zm0-25c-15-7-14-22 2-35 12 12 12 26-2 35Z" />
        <path d="m132 65-32-17m40 20 25-19" fill="none" stroke="#389b60" strokeWidth="2.4" />
      </g>
      <g className={styles.bloom} fill="#ffadc4" stroke={ink} strokeWidth="2.1">
        <path d="M140 12c-6-8-12-6-13 1-8-2-11 4-5 10-3 7 2 12 9 9 5 8 13 6 15-1 7 2 13-5 8-10 4-6-3-13-9-10-1-6-5-6-5 1Z" />
        <circle cx="138" cy="22" r="5.4" fill="#ffce60" />
      </g>
      <g stroke={ink} strokeWidth="3.7">
        <path d="M91 82h83l-8 29c-2 12-64 12-67 0Z" fill="#f39359" />
        <path d="M101 108q36 9 63-1" fill="none" stroke="#d76e58" strokeWidth="3" />
        <rect x="85" y="75" width="94" height="16" rx="5" fill="#ffb96e" />
        <path d="M91 81h24" fill="none" stroke="#ffe3a9" strokeWidth="2.7" />
        <path d="M119 100v1m26-1v1" strokeWidth="4.9" />
        <path d="M128 103q5 5 10 0" fill="none" strokeWidth="2.4" />
      </g>
      <g className={styles.homeCan} stroke={ink} strokeWidth="3.3">
        <path d="M271 29c21-12 28 8 15 20l-12 4-2-8 8-4c5-4 3-9-8-6Z" fill="#b4e4fa" />
        <path d="m227 38-21-12-6 8 27 19Z" fill="#87c5ed" />
        <path d="m203 25 5 4-7 10-8-6Z" fill="#bddef5" />
        <path d="m224 27 46-1 7 32q-21 17-54 5Z" fill="#7bb9e9" />
        <path d="M229 33l37-2m-33 8 13-1" fill="none" stroke="#e6f7ff" strokeWidth="2.7" />
        <path d="M250 37q1 7 7 9-6 2-7 9-1-7-8-9 7-2 8-9Z" fill="#f4fcff" strokeWidth="1.6" />
        <g className={styles.homeDrops} fill="#88ccf6" stroke="#385c8a" strokeWidth="1.9">
          <path d="M195 48q-9 9-4 12 6 3 6-8Zm-9 15q-10 11-4 14 7 2 6-10Zm22-9q-9 11-3 13 6 2 5-9Z" />
        </g>
      </g>
      <path className={styles.waterArc} d="M198 47q-27 1-40 20l-7 8m35-19q-13 9-16 19" fill="none" stroke="#44a6e1" strokeWidth="3.2" strokeDasharray="3 7" />
    </>
  );
}

function SizeArt() {
  return (
    <>
      <ellipse cx="125" cy="120" fill="#b7873b" opacity=".21" rx="66" ry="9" />
      <ellipse cx="230" cy="120" fill="#b7873b" opacity=".21" rx="37" ry="7" />
      <g className={styles.measureMark}>
        <path d="M137 22h77" fill="none" stroke="#ab683b" strokeWidth="2.2" strokeDasharray="6 5" />
        <path d="M80 31l-13-5m16 0-5-9m2 22-14 3" fill="none" stroke="#ab683b" strokeWidth="3.2" />
      </g>
      <g stroke={ink} strokeWidth="3.4">
        <g className={styles.giraffeNeck}>
          <path d="M119 52h26l4 42-39-5Z" fill="#ffc755" />
          <path d="M129 64q12-5 14 5-1 5-11 4m-12 7q6-3 9 2-1 5-8 5" fill="#dc8f3b" stroke="none" />
        </g>
        <path d="M111 78q16 5 36 0l2 16 11 3-2 21-13 3-4-13-10 1-4 12-14-1-2-11-10-1-4 10-13-3 1-22c1-11 12-14 26-15Z" fill="#ffc755" />
        <path d="M88 86c-9-3-11 5-15 9" fill="none" />
        <path d="M110 79q6-9 15-4 6 5 1 11-6 6-16 1Zm31-12q-13-5-15 6 0 9 16 9Zm-46 29q12-5 15 6-2 5-14 4m45-8 10-4 6 6-7 5Z" fill="#dc8f3b" stroke="none" />
        <g className={styles.giraffeHead}>
          <path d="M119 30l-5-12m23 11 5-12" fill="none" />
          <circle cx="114" cy="17" r="4.2" fill="#d9954d" />
          <circle cx="143" cy="16" r="4.3" fill="#d9954d" />
          <path d="M106 37q-16 0-20-11 15-7 27 3m31 1q13-11 26-2-2 10-18 12" fill="#ffcd57" />
          <path d="M106 43c0-15 11-21 24-21 14 0 25 7 26 21 2 17-10 23-24 23-15 0-26-9-26-23Z" fill="#ffd36a" />
          <path d="M117 51q1-10 14-10 14 0 16 10c1 7-5 12-16 12-9 0-15-4-14-12Z" fill="#fff1b7" strokeWidth="2.1" />
          <path d="M120 37v1m21-1v1m-13 13q3 5 7 0" fill="none" strokeWidth="3.4" />
          <path d="M127 28l3 5m6-7 2 5" stroke="#d58b3c" strokeWidth="3" />
        </g>
        <rect x="211" y="14" width="43" height="109" rx="7" fill="#ffce55" />
        <rect className={styles.gauge} x="242" y="21" width="6" height="96" rx="3" fill="#ef9550" stroke="none" />
        <path d="M222 23h23v90" fill="none" stroke="#ffeb9d" strokeWidth="3" />
        <path d="M213 24h14m-14 10h8m-8 10h14m-14 10h8m-8 10h14m-14 10h8m-8 10h14m-14 10h8m-8 10h14m-14 10h8" fill="none" strokeWidth="2.4" />
      </g>
    </>
  );
}

function Pad({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={ink} strokeWidth="3.2" transform={`translate(${x} ${y})`}>
      <path d="M-44 0c0-8 17-15 43-15 25 0 41 7 47 14l-15 6 15 3C37 16 17 20-2 20-22 20-43 12-44 5Z" fill="#57ac6c" />
      <path d="M-44-3c0-8 17-15 43-15 25 0 41 7 47 14L31 2l15 3C37 13 17 17-2 17-22 17-43 9-44 2Z" fill="#9bd96d" />
      <path d="M-32-2q13-12 37-10" fill="none" stroke="#d4ef92" />
    </g>
  );
}

function FrogArt() {
  return (
    <>
      <path d="M8 111q19-21 57-20c27 1 47 8 111 7 39-1 57-10 94-9 27 1 46 13 48 25v18H8Z" fill="#91ddd6" />
      <path d="M14 122q8 5 20 3m76 0q18-8 34-5m78 8q10-5 21-4m54-5q9-3 15-2" fill="none" stroke="#d9f7ed" strokeWidth="2.5" />
      <g fill="none" stroke="#518c67" strokeWidth="2.9">
        <path d="M34 103q-3-15-7-45m12 43q4-20 14-29m225 27q10-18 14-46m-11 43-5-16" />
        <path d="M28 66l-3-15m26 27 6-13m233-6 4-14" stroke="#a66c4d" strokeWidth="5.5" />
        <path d="M28 63l-3-12m29 24 4-10m233-10 3-10" stroke="#e8a76c" strokeWidth="3" />
      </g>
      <Pad x={83} y={111} />
      <Pad x={237} y={113} />
      <g className={styles.frogLeap} stroke={ink} strokeWidth="3.3">
        <path d="M148 58c-12 8-20 12-33 13-7 0-12-5-11-9l6-1-3-5q1-5 7-3 4-4 9 0l15-9Zm29-4c11 8 19 12 34 13 7 0 11-5 11-9l-6-1 3-5q-1-5-7-3-4-4-9 0l-15-8Z" fill="#83cb70" />
        <path d="M149 67q-18 2-25 19l-7 8q-4 4-1 7l7-3 3 4 5-6 5 1 9-14m25-15q18 2 25 19l7 8q4 4 1 7l-7-3-3 4-5-6-5 1-9-14" fill="#77c874" />
        <path d="M136 64q7-18 27-18t26 18c8 25-5 29-25 30s-33-8-28-30Z" fill="#7dcf77" />
        <ellipse cx="164" cy="72" rx="15" ry="19" fill="#e7ed9d" stroke="none" />
        <path d="M126 49c1-14 11-22 24-23 11-14 28-12 38 2 12 3 16 12 15 23-1 18-18 27-40 27-20 0-38-9-37-29Z" fill="#8add77" />
        <circle cx="146" cy="27" r="16" fill="#fff9ed" />
        <circle cx="177" cy="26" r="16" fill="#fff9ed" />
        <circle cx="149" cy="29" r="7.1" fill={ink} stroke="none" />
        <circle cx="180" cy="28" r="7.1" fill={ink} stroke="none" />
        <path d="M147 27h.1m31-1h.1" stroke="#fff" strokeWidth="3.2" />
        <path d="M144 51q20 9 41 0-5 14-21 14-13 0-20-14Z" fill="#38233f" strokeWidth="2.7" />
        <path d="M158 62q8-6 15-1-8 5-15 1Z" fill="#fa91a2" stroke="none" />
        <path d="M136 49h3m51 0h3" stroke="#f68a9c" strokeWidth="4" />
      </g>
      <g className={styles.pondRipples} fill="none" stroke="#4daeb4" strokeWidth="2.4">
        <path d="M94 82q8-9 17-10m-8 17q8-9 14-10m87 1q11 1 18 7m-19 1q7 1 11 6" />
      </g>
      <g className={styles.frogSplash} fill="none" stroke="#2a9ba7" strokeWidth="3">
        <path d="M203 111c-9-4-14-13-12-16 3-4 9 4 14 9m62 7c10-6 13-15 11-18-3-2-8 6-12 11m-62 17q9 3 17 2m25 1q12 1 20-5" />
        <path d="m193 87-3-4m89 1 3-4" stroke="#eefffa" />
      </g>
    </>
  );
}

const cardArt = {
  "guess-the-movie": MovieArt,
  "guess-the-book": BookArt,
  "guess-the-word": WordArt,
  "guess-the-plant": PlantArt,
  "guess-the-size": SizeArt,
  "yes-or-no": FrogArt,
};

const slugOrder = Object.keys(cardArt);
const actionDuration = 1750;

function useCardAnimation(order: number, isMovie: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [reaction, setReaction] = useState<MunchReaction>("idle");

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const link = element.closest("a");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touchInput = window.matchMedia("(hover: none) and (pointer: coarse)");
    let hasIntroduced = false;
    let introTimer: number | undefined;
    let reactionTimer: number | undefined;
    let finishTimer: number | undefined;

    function clearAction() {
      window.clearTimeout(introTimer);
      window.clearTimeout(reactionTimer);
      window.clearTimeout(finishTimer);
      delete element?.dataset.performing;
    }

    function stop() {
      clearAction();
      if (isMovie) setReaction("idle");
    }

    function start() {
      if (!element || element.dataset.inView !== "true" || element.dataset.performing || reducedMotion.matches) return;

      element.dataset.performing = "true";
      if (isMovie) {
        setReaction("ready");
        reactionTimer = window.setTimeout(() => setReaction("correct"), 555);
      }
      finishTimer = window.setTimeout(stop, actionDuration);
    }

    function playFromPointer(event: PointerEvent) {
      if (event.pointerType !== "touch") start();
    }

    function playFromKeyboard() {
      if (link?.matches(":focus-visible")) start();
    }

    const unobserve = observeArtVisibility(element, (visible) => {
      if (!visible) {
        stop();
      } else if (!hasIntroduced && touchInput.matches && !reducedMotion.matches) {
        introTimer = window.setTimeout(() => {
          hasIntroduced = true;
          start();
        }, 115 + order * 135);
      }
    });

    link?.addEventListener("pointerenter", playFromPointer);
    link?.addEventListener("focus", playFromKeyboard);
    reducedMotion.addEventListener("change", stop);
    return () => {
      unobserve();
      link?.removeEventListener("pointerenter", playFromPointer);
      link?.removeEventListener("focus", playFromKeyboard);
      reducedMotion.removeEventListener("change", stop);
      clearAction();
    };
  }, [isMovie, order]);

  return { ref, reaction };
}

export function HomeGameArt({ slug }: { slug: string }) {
  const Art = cardArt[slug as keyof typeof cardArt];
  const order = Math.max(0, slugOrder.indexOf(slug));
  const isMovie = slug === "guess-the-movie";
  const { ref, reaction } = useCardAnimation(order, isMovie);

  return (
    <div
      aria-hidden="true"
      className={styles.gameArt}
      data-home-game-art={slug}
      data-in-view="false"
      ref={ref}
      style={{
        "--game-art-delay": `${order * -159}ms`,
        "--action-duration": `${actionDuration}ms`,
      } as CSSProperties}
    >
      {Art ? (
        <>
          <svg focusable="false" height="132" viewBox="0 0 320 132" width="320" strokeLinecap="round" strokeLinejoin="round">
            <Art />
          </svg>
          {isMovie && (
            <div className={styles.movieCreature}><MunchMonster reaction={reaction} /></div>
          )}
        </>
      ) : <Pip className={styles.colorCreature} variant="hero" />}
    </div>
  );
}
