import { useId, type ReactNode } from "react";

import type { ResultArt } from "@/lib/play/types";

import styles from "./VariantScenes.module.css";

export type GameMotion = "idle" | "waiting" | "wrong" | "correct";

type SceneProps = {
  motion: GameMotion;
  eventId?: number;
  art?: ResultArt;
  side?: "yes" | "no";
};

function Stage({ kind, motion, eventId = 0, side, children }: SceneProps & {
  kind: "book" | "plant" | "frog";
  children: ReactNode;
}) {
  return (
    <div aria-hidden="true" className={styles.scene} data-motion={motion} data-side={side} data-variant-scene={kind}>
      <svg focusable="false" height="260" viewBox="0 0 420 260" width="420">
        <g key={`${motion}:${eventId}`} strokeLinecap="round" strokeLinejoin="round">
          {children}
        </g>
      </svg>
    </div>
  );
}

function Sparkle({ x, y, colour = "#f6cf68" }: { x: number; y: number; colour?: string }) {
  return <path d="M0-10Q1 0 9 0 1 2 0 10-1 2-9 0-1 0 0-10Z" fill={colour} stroke="#362749" strokeWidth="1.8" transform={`translate(${x} ${y})`} />;
}

function BookGuest({ rabbit, solved }: { rabbit: boolean; solved: boolean }) {
  return rabbit ? (
    <g className={styles.bookGuest} stroke="#382143" strokeWidth="3.4">
      <path d="M198 108c-16-18-19-65-5-67 12-2 20 29 20 47 3-27 18-49 26-42 10 8-1 43-11 58" fill="#fff8ef" />
      <path d="M200 94c-5-14-9-30-7-38 7 6 12 24 13 38m13 0c5-17 11-30 16-34 0 9-5 26-10 35" fill="#f5a6c2" stroke="none" />
      <path d="M178 131c0-24 19-40 40-40 21 0 38 16 38 37 0 20-16 34-38 34-24 0-40-13-40-31Z" fill="#fff8ef" />
      <path d="M206 124v2m22-2v2" fill="none" strokeWidth="5" />
      <path d="M214 130q4 4 8 0m-4 3q-3 7-7 2m7-2q3 7 7 2" fill="none" strokeWidth="2.4" />
      <circle cx="193" cy="135" r="4.5" fill="#ef9bb9" stroke="none" />
      <circle cx="241" cy="135" r="4.5" fill="#ef9bb9" stroke="none" />
      <path d="M247 130q19 0 20-19" fill="none" stroke="#ac7755" strokeWidth="2" />
      <circle cx="270" cy="112" r="12" fill="#f7c972" />
      <circle cx="270" cy="112" r="8" fill="#fff2c5" stroke="#a56946" strokeWidth="1.5" />
      <path d="M270 107v5l3 2" fill="none" strokeWidth="1.5" />
    </g>
  ) : (
    <g className={styles.bookGuest} stroke="#382143" strokeWidth="3.4">
      <path d="M174 166c-3-27 9-57 36-62 33-7 46 18 43 42-3 21-21 31-40 32-16 1-28-3-39-12Z" fill="#be9be5" />
      <path d="M205 106q-2-12-10-15m25 13q5-11 13-12" fill="none" />
      <circle cx="194" cy="91" r="3.2" fill="#f1c47c" />
      <circle cx="234" cy="92" r="3.2" fill="#f1c47c" />
      <circle cx="201" cy="133" r="9.5" fill="#fdf4fe" strokeWidth="2.5" />
      <circle cx="228" cy="133" r="9.5" fill="#fdf4fe" strokeWidth="2.5" />
      <path d="M211 132h7m-15 1v2m23-2v2m-16 12q5 6 11 0" fill="none" strokeWidth="2.8" />
      <path d="M180 158q12 6 26 5" fill="none" stroke="#a67fd4" strokeWidth="3" />
      {solved && <path d="M251 118h13v27l-6.5-4-6.5 4Z" fill="#f5ba75" strokeWidth="2.6" />}
    </g>
  );
}

export function BookScene(props: SceneProps) {
  const id = useId();
  const paper = `${id}-paper`;
  const cover = `${id}-cover`;
  const settled = props.motion === "correct" || props.motion === "wrong";

  return (
    <Stage kind="book" {...props}>
      <defs>
        <linearGradient id={paper} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fffae8" />
          <stop offset="1" stopColor="#f8dfbb" />
        </linearGradient>
        <linearGradient id={cover} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ef9cb0" />
          <stop offset="1" stopColor="#d9799e" />
        </linearGradient>
      </defs>
      <ellipse cx="209" cy="222" fill="#9c587b" opacity=".15" rx="176" ry="16" />
      <ellipse cx="210" cy="130" fill="#fff4ed" opacity=".53" rx="136" ry="96" />
      <Sparkle x={59} y={112} />
      <Sparkle x={367} y={116} />
      <Sparkle x={75} y={81} colour="#fff8e7" />
      {settled && <BookGuest solved={props.motion === "correct"} rabbit={props.motion === "correct" && props.art === "rabbit-watch"} />}

      <g stroke="#382143" strokeWidth="4">
        <path d="M54 128q89-5 157 35 72-41 158-35l17 75q-89 4-165 24l-8 2-10-2Q118 206 35 203Z" fill={`url(#${cover})`} />
        <path d="M58 129q94 0 152 36 59-35 154-36l15 67q-99 2-169 25-69-21-166-25Z" fill="#e5b48e" />
        <path d="M62 116q80 1 149 42v60q-81-30-161-30Z" fill={`url(#${paper})`} />
        <path d="M211 158q65-42 150-42l14 72q-87 4-164 30Z" fill={`url(#${paper})`} />
        <path d="M63 188q75 4 148 30 74-25 153-30" fill="none" stroke="#be9368" strokeWidth="2.2" />
        <path d="M158 178l17 5-8 40-7-7-10 4Z" fill="#e47d9d" strokeWidth="2.7" />
      </g>
      <g fill="none" opacity=".69" stroke="#bb8d66" strokeWidth="2.8">
        <path d="M79 136q57 4 110 26m-114-13q58 4 113 25m-117-11q55 4 108 23" />
        <path d="M232 162q56-24 112-26m-111 37q63-25 114-23m-111 36q63-22 115-24" />
      </g>

      <g className={styles.pageTurn}>
        <path d="M211 158q64-42 150-42l13 72q-83 4-163 30Z" fill="#fff6dc" stroke="#382143" strokeWidth="3.4" />
        <path d="M237 160q56-23 106-26m-105 40q56-22 109-24m-106 36q57-21 109-23" fill="none" stroke="#c79c74" strokeWidth="2.5" />
      </g>
    </Stage>
  );
}

const flowerPetals = [0, 45, 90, 135, 180, 225, 270, 315];

function Sunflower() {
  return (
    <g stroke="#414434" strokeWidth="2.4" transform="translate(210 68)">
      {flowerPetals.map((angle) => (
        <path d="M0-11c-12-3-11-15 0-22 11 7 12 19 0 22Z" fill="#fbd476" key={angle} transform={`rotate(${angle})`} />
      ))}
      <circle cy="0" r="15" fill="#9c6746" />
      <path d="M-4-5h.1m7-1h.1m-2 6h.1m5 4h.1m-10 3h.1" stroke="#f1c071" strokeWidth="3" />
    </g>
  );
}

function Tulip() {
  return (
    <g transform="translate(210 71)" stroke="#76414b" strokeWidth="2.6">
      <path d="M0-15 11-24l4 13 14-6C27 2 17 19 0 19S-26 2-29-17l14 6 4-13Z" fill="#f19da0" />
      <path d="M0 18c-13-5-18-18-15-29M0 18c13-5 18-18 15-29" fill="none" stroke="#ce6175" />
    </g>
  );
}

function Fern() {
  const fronds = [0, 1, 2, 3, 4];
  return (
    <g stroke="#31634b" strokeWidth="2.4" fill="#a9d57d">
      {[-28, 0, 28].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 210 172)`}>
          <path d="M210 172V61" strokeWidth="3" />
          {fronds.map((index) => {
            const y = 145 - index * 16;
            const spread = 25 - index * 3;
            return <path key={index} d={`M210 ${y}q-${spread} 0-${spread} -16 20 1 ${spread} 16m0 0q${spread} 0 ${spread} -16-20 1-${spread} 16`} />;
          })}
          <path d="M210 80q-12-11 0-26 12 15 0 26Z" />
        </g>
      ))}
    </g>
  );
}

export function PlantScene(props: SceneProps) {
  const id = useId();
  const clay = `${id}-clay`;
  const leaf = `${id}-leaf`;
  const can = `${id}-can`;

  return (
    <Stage kind="plant" {...props}>
      <defs>
        <linearGradient id={clay} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffad7b" />
          <stop offset="1" stopColor="#e77e6a" />
        </linearGradient>
        <linearGradient id={leaf} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#b0e281" />
          <stop offset="1" stopColor="#62bc7e" />
        </linearGradient>
        <linearGradient id={can} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#b8e3fa" />
          <stop offset="1" stopColor="#70afd9" />
        </linearGradient>
      </defs>
      <ellipse cx="207" cy="151" fill="#f0fbde" opacity=".48" rx="132" ry="104" />
      <ellipse cx="211" cy="226" fill="#3d7458" opacity=".18" rx="108" ry="11" />
      <Sparkle x={104} y={125} />
      <Sparkle x={117} y={155} colour="#fff8e7" />
      <Sparkle x={320} y={158} />

      <ellipse cx="210" cy="173" rx="56" ry="9" fill="#865d44" stroke="#314439" strokeWidth="3.8" />
      <path d="M206 164q8-3 13 .5-3 6-9 7-5-1-4-7Z" fill="#e3ad69" stroke="#604837" strokeWidth="2" />
      {props.motion === "correct" ? (
        <g className={styles.growth} fill={`url(#${leaf})`} stroke="#314439" strokeWidth="4">
          {props.art === "fern" ? <Fern /> : (
            <>
              <path d="M210 172q2-51 0-99" fill="none" strokeWidth="5" />
              <path d="M209 147c-24-14-40-16-53-39 29-5 47 8 53 39Zm3-12c8-30 29-46 51-49-8 29-24 44-51 49ZM211 105q-23-12-30-35c18 0 29 11 30 35Z" />
              <path d="M209 146q-19-20-36-27m40 13q15-23 29-32" fill="none" stroke="#3d8c58" strokeWidth="2.2" />
              {props.art === "sunflower" ? <Sunflower /> : props.art === "tulip" ? <Tulip /> : (
                <path d="M210 89c-15-15-15-35 1-49 15 18 15 34-1 49Z" />
              )}
            </>
          )}
        </g>
      ) : (
        <g className={styles.sprout} fill={`url(#${leaf})`} stroke="#314439" strokeWidth="3.8">
          <path d="M211 172q1-22-1-42" fill="none" strokeWidth="4.6" />
          <path d="M210 160c-17-4-33-14-39-32 21-3 34 8 39 32Zm1 3c7-17 23-25 40-22-7 14-22 23-40 22Zm-1-24c-13-9-13-20 1-30 12 10 13 21-1 30Z" />
          <path d="M209 158l-25-21m29 24 24-12" fill="none" stroke="#4e9e5d" strokeWidth="2.2" />
        </g>
      )}

      <g stroke="#314439" strokeWidth="4">
        <path d="M155 176h111l-9 37c-4 14-89 15-94 0Z" fill={`url(#${clay})`} />
        <path d="M165 207q44 10 91 0" fill="none" opacity=".62" stroke="#b95f5b" strokeWidth="3" />
        <path d="M159 164h102c8 0 12 4 12 10s-4 10-12 10H159c-8 0-12-4-12-10s4-10 12-10Z" fill="#ffb985" />
        <path d="M160 171h34" fill="none" stroke="#ffe2ad" strokeWidth="3" />
        <path d="M191 195v2m38-2v2" strokeWidth="5" />
        <path d="M205 201q5 6 11 0" fill="none" strokeWidth="2.7" />
      </g>

      <g className={styles.wateringCan} stroke="#314439" strokeWidth="3.8">
        <path d="M349 90c24-11 32 11 16 25l-14 7-4-10 12-6c7-6 3-12-9-6Z" fill="#bfe7f3" />
        <path d="M298 110l-30-16-7 11 36 26Z" fill="#83bedf" />
        <path d="m263 91 10 7-9 13-11-8Z" fill="#c2e7f7" />
        <path d="m297 92 53-1 7 43c-15 13-43 15-62 5Z" fill={`url(#${can})`} />
        <path d="M301 100l43-1m-39 10 18-1" fill="none" stroke="#e5f7fe" strokeWidth="3.4" />
        <path d="M331 108q0 8 7 11-7 1-7 9-2-8-8-9 7-3 8-11Z" fill="#e7f5fe" strokeWidth="1.9" />
        <g className={styles.droplets} fill="#87cdf1" stroke="#467fa5" strokeWidth="1.6">
          <path d="M247 114c-5 5-8 10-3 12s8-3 3-12Z" />
          <path d="M231 126c-7 7-10 13-3 15 6 1 9-5 3-15Z" />
          <path d="M215 145c-5 5-8 10-3 12s8-3 3-12Z" />
        </g>
      </g>
    </Stage>
  );
}

function LilyPad({ side }: { side: "yes" | "no" }) {
  return (
    <g className={side === "yes" ? styles.yesPad : styles.noPad} transform={side === "yes" ? undefined : "translate(208 0)"}>
      <g className={styles.pad} stroke="#2a3e43" strokeWidth="3.8">
        <path d="M42 204c2-12 28-20 62-20 29 0 54 7 59 17l-23 7 23 4c-9 12-31 18-60 18-35 0-63-11-61-26Z" fill="#56996e" />
        <path d="M42 200c2-12 28-20 62-20 29 0 54 7 59 17l-23 7 23 4c-9 12-31 18-60 18-35 0-63-11-61-26Z" fill="#a0d97c" />
        <path d="M55 201q22-14 52-12m-1 21 27-6" fill="none" stroke="#d4ee97" strokeWidth="3.3" />
      </g>
    </g>
  );
}

export function FrogScene({ side = "yes", ...props }: SceneProps) {
  const id = useId();
  const frog = `${id}-frog`;
  const pond = `${id}-pond`;

  return (
    <Stage kind="frog" side={side} {...props}>
      <defs>
        <linearGradient id={pond} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#a1e0d3" />
          <stop offset="1" stopColor="#7acac6" />
        </linearGradient>
        <linearGradient id={frog} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#b9e88b" />
          <stop offset="1" stopColor="#6bbd7a" />
        </linearGradient>
      </defs>
      <ellipse cx="209" cy="147" fill="#ebfcec" opacity=".52" rx="138" ry="100" />
      <path d="M23 189q17-36 76-39c34-2 67 11 108 7 44-3 60-13 95-11 47 2 84 15 94 37 14 30-45 58-185 61-127 3-201-16-188-55Z" fill={`url(#${pond})`} />
      <path d="M40 191q25-10 44-6m68 45q23-9 43-2m37-14q16-5 27-2m80-38q21 3 36 8" fill="none" stroke="#64b8b2" strokeWidth="2.6" />
      <g fill="none" stroke="#4d986e" strokeWidth="3.4">
        <path d="M55 179q-1-32-14-54m16 55q4-20 14-36m289 31q10-22 13-47" />
        <path d="M42 133l-5-17m32 35 8-16m294 4 4-19" stroke="#77594f" strokeWidth="6.5" />
        <path d="M42 132l-4-15m32 33 7-14m295 2 3-17" stroke="#e1a56a" strokeWidth="3.6" />
      </g>

      <LilyPad side="yes" />
      <LilyPad side="no" />
      <path d="M160 165q9-16 49-16c25-1 43 4 52 14l7 19q-16 14-59 14c-29 0-52-5-58-12Z" fill="#759f99" stroke="#2a3e43" strokeWidth="3.5" />
      <path d="M160 165q24 13 101-2m-105 18q32 13 108 0" fill="none" stroke="#51786f" strokeWidth="2.7" />

      <g className={styles.frog} stroke="#2a3e43" strokeWidth="3.8">
        <path d="M186 146c-20-12-34 4-26 22 3 6 12 10 19 8l14-16Zm47 0c20-12 34 4 26 22-3 6-12 10-19 8l-14-16Z" fill="#80c581" />
        <path d="M181 152c0-20 13-33 29-33s28 13 29 33c0 23-8 27-29 27-20 0-29-5-29-27Z" fill={`url(#${frog})`} />
        <path d="M191 161q0-16 19-17 18 0 18 17c0 10-6 15-18 15-12 0-19-5-19-15Z" fill="#e6efa8" stroke="none" />
        <path d="M168 118c0-12 6-23 17-28 3-15 12-23 25-19 3 1 6 2 10 5 11-12 29-3 30 15 11 6 15 18 13 30-2 18-19 29-47 29-29 0-49-12-48-32Z" fill={`url(#${frog})`} />
        <path d="M201 103c0 8-5 14-12 14-7 0-12-6-12-14 0-9 5-15 12-15 7 0 12 6 12 15Zm44 0c0 8-5 14-12 14-7 0-12-6-12-14 0-9 5-15 12-15 7 0 12 6 12 15Z" fill="#fffae9" strokeWidth="3.1" />
        <path d="M190 102v5m44-5v5" stroke="#29263c" strokeWidth="6.5" />
        <path d="M191 101h.1m44 0h.1" stroke="#fff" strokeWidth="2.7" />
        <path d="M187 122q24 10 51 0c-4 11-13 17-25 17-13 0-22-6-26-17Z" fill="#38293e" strokeWidth="2.8" />
        <path d="M204 135q8-7 18 0-9 5-18 0Z" fill="#f195a0" stroke="none" />
        <path d="M177 131h4m68 0h4" stroke="#ed9da3" strokeWidth="4.5" />
        <path d="M191 155q-4 8-7 17-9-1-14 6h23m35-23q4 8 7 17 9-1 14 6h-23" fill="#99d388" strokeWidth="3.4" />
        {props.motion === "correct" && (
          <g className={styles.crown}>
            <path d="M193 69l-5-22 14 8 9-13 9 13 15-8-5 22Z" fill="#fbd36e" stroke="#3c3042" strokeWidth="3.4" />
            <path d="M196 64h31" fill="none" stroke="#d79558" strokeWidth="2.2" />
            <circle cx="211" cy="60" r="3.3" fill="#eca784" stroke="none" />
          </g>
        )}
      </g>

      {props.motion === "wrong" && (
        <g transform={side === "yes" ? "translate(-104 0)" : "translate(104 0)"}>
          <g className={styles.splash} fill="#c5f1e8" stroke="#61aaa7" strokeWidth="2.1">
            <path d="M210 209c-17-8-36-23-34-32 11 1 21 10 34 23 11-13 23-22 35-23 0 10-20 25-35 32Z" />
            <path d="M171 169c-5 6-2 11 3 9 5-1 4-7-3-9Zm79-5c-8 1-11 7-6 10s10-1 6-10Z" />
            <path d="M185 201q-10 1-15 8m66-8q11 1 16 8" fill="none" strokeWidth="3" />
          </g>
        </g>
      )}
    </Stage>
  );
}
