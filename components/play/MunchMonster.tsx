"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";

import styles from "./MunchMonster.module.css";

export type MunchReaction = "idle" | "ready" | "chew" | "wrong" | "correct";

const cookieEffects: Partial<Record<MunchReaction, string>> = {
  chew: styles.cookieChew,
  correct: styles.cookieSwallow,
  wrong: styles.cookieSpit,
};

type Particle = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
};

const celebration: Particle[] = [
  { x: 118, y: 113, dx: -66, dy: -49, color: "#a068dd" },
  { x: 133, y: 103, dx: -42, dy: -66, color: "#f2bd64" },
  { x: 147, y: 98, dx: -18, dy: -76, color: "#ce96ee" },
  { x: 172, y: 101, dx: 26, dy: -75, color: "#f7c879" },
  { x: 191, y: 111, dx: 49, dy: -60, color: "#af7ee5" },
  { x: 201, y: 129, dx: 73, dy: -36, color: "#f1b55c" },
  { x: 105, y: 151, dx: -71, dy: -23, color: "#f6c879" },
  { x: 206, y: 153, dx: 79, dy: -12, color: "#c38bea" },
];

const crumbs: Particle[] = [
  { x: 142, y: 164, dx: -50, dy: 22, color: "#be7d3e" },
  { x: 148, y: 169, dx: -30, dy: 40, color: "#e5a953" },
  { x: 166, y: 166, dx: 21, dy: 37, color: "#ad6939" },
  { x: 174, y: 162, dx: 48, dy: 24, color: "#e2a650" },
  { x: 179, y: 161, dx: 61, dy: 7, color: "#c48343" },
];

function Particles({ particles, celebrate }: { particles: Particle[]; celebrate: boolean }) {
  return (
    <g>
      {particles.map(({ x, y, dx, dy, color }, index) => (
        <path
          className={celebrate ? styles.confetti : styles.crumb}
          d={celebrate && index % 3 === 0 ? "M0 -5L2 -1L5 0L2 2L0 5L-2 2L-5 0L-2 -1Z" : "M-3 -3L3 -2L2 3L-2 3Z"}
          fill={color}
          key={x}
          style={{
            "--munch-start-x": `${x}px`,
            "--munch-start-y": `${y}px`,
            "--munch-end-x": `${x + dx}px`,
            "--munch-end-y": `${y + dy}px`,
            "--munch-twist": `${index % 2 ? 70 : -85}deg`,
          } as CSSProperties}
        />
      ))}
    </g>
  );
}

export function MunchMonster({ reaction, eventId = 0, className }: {
  reaction: MunchReaction;
  eventId?: number;
  className?: string;
}) {
  const figure = useRef<HTMLDivElement>(null);
  const colourId = useId();
  const fur = `${colourId}-fur`;
  const tummy = `${colourId}-tummy`;
  const horn = `${colourId}-horn`;
  const cookieEffect = cookieEffects[reaction];

  useEffect(() => {
    const element = figure.current;
    if (!element) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let x = 0;
    let y = 0;

    const resetGaze = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      element.style.removeProperty("--munch-eye-x");
      element.style.removeProperty("--munch-eye-y");
    };

    const updateGaze = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType === "touch" || element.closest('[data-in-view="false"]')) return;
      x = event.clientX;
      y = event.clientY;
      if (frame) return;

      frame = requestAnimationFrame(() => {
        frame = 0;
        const bounds = element.getBoundingClientRect();
        const moveX = Math.min(5, Math.max(-5, (x - bounds.left - bounds.width / 2) / 32));
        const moveY = Math.min(3.5, Math.max(-3.5, (y - bounds.top - bounds.height * 0.45) / 35));
        element.style.setProperty("--munch-eye-x", `${moveX}px`);
        element.style.setProperty("--munch-eye-y", `${moveY}px`);
      });
    };

    window.addEventListener("pointermove", updateGaze, { passive: true });
    window.addEventListener("blur", resetGaze);
    document.documentElement.addEventListener("pointerleave", resetGaze);
    reducedMotion.addEventListener("change", resetGaze);
    return () => {
      resetGaze();
      window.removeEventListener("pointermove", updateGaze);
      window.removeEventListener("blur", resetGaze);
      document.documentElement.removeEventListener("pointerleave", resetGaze);
      reducedMotion.removeEventListener("change", resetGaze);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={className ? `${styles.figure} ${className}` : styles.figure}
      data-munch-reaction={reaction}
      ref={figure}
    >
      <svg className={styles.art} focusable="false" height="266" viewBox="0 0 320 266" width="320">
        <defs>
          <linearGradient id={fur} gradientUnits="userSpaceOnUse" x1="146" x2="172" y1="32" y2="233">
            <stop stopColor="#b9f477" />
            <stop offset=".49" stopColor="#6edc88" />
            <stop offset="1" stopColor="#39bb90" />
          </linearGradient>
          <radialGradient id={tummy} cx=".45" cy=".25" r=".8">
            <stop stopColor="#baff99" />
            <stop offset="1" stopColor="#8bdf93" />
          </radialGradient>
          <linearGradient id={horn} gradientUnits="userSpaceOnUse" x1="158" x2="158" y1="34" y2="83">
            <stop stopColor="#ffedaa" />
            <stop offset="1" stopColor="#ffc978" />
          </linearGradient>
        </defs>

        <ellipse cx="160" cy="239" fill="#5a4370" opacity=".15" rx="101" ry="10" />
        <ellipse cx="160" cy="240" fill="#312140" opacity=".12" rx="66" ry="5" />
        {/* The drop target stays fixed while the illustration reacts. */}
        <ellipse cx="160" cy="162" data-munch-mouth="" fill="none" pointerEvents="none" rx="27" ry="18" />

        <g key={`${reaction}:${eventId}`}>
          <g className={styles.monster} strokeLinecap="round" strokeLinejoin="round">
            <path
              fill="#4bc896"
              stroke="#2a1945"
              strokeWidth="4"
              d="M95 210c-13 5-20 14-19 23 1 9 20 12 38 7l15-6-8-20Zm105 3-7 20 15 6c17 5 36 2 37-7 1-10-7-17-20-22Z"
            />
            <path d="M88 237q0-6 5-11m11 13q-2-5 1-8m119-5q6 5 7 11m-15 2q2-5-1-8" fill="none" stroke="#2fa177" strokeWidth="2.7" />

            <path
              fill={`url(#${horn})`}
              stroke="#2a1945"
              strokeWidth="4.3"
              d="M76 84c-9-14-11-40-6-52 15 6 29 18 39 33Zm136-19c11-17 26-28 40-34 5 14 1 41-8 54Z"
            />
            <path
              d="M72 53q9-1 16-7m-12 20q12-2 22-10m137-10q7 6 16 7m-26 3q12 9 22 10"
              fill="none"
              stroke="#ec935d"
              strokeWidth="4.6"
            />

            <path
              d="M62 192c-16-21-17-43-10-64l-7 2c3-15 9-25 18-34l-8 1c11-17 24-27 44-35 10-4 20-6 33-8l-9-10c13-3 24-3 37 0 4-11 12-20 23-24 0 10 3 19 9 23 9-4 20-3 31 1l-10 10c25 6 42 16 55 35l-7-1c8 11 14 23 16 39l-7-4c8 26 6 49-9 70l9 5c-10 6-20 8-31 7-20 19-48 28-80 28-33 0-64-9-85-28-9 1-19-1-29-7Z"
              fill={`url(#${fur})`}
              stroke="#2a1945"
              strokeWidth="4.8"
            />
            <path d="M74 103c10-18 27-32 46-37m9-2 7-1m39-19q1-5 5-8" fill="none" opacity=".78" stroke="#e7ffb1" strokeWidth="5.2" />
            <path d="M58 157c3 30 19 51 46 62m157-62c-4 30-19 52-46 62" fill="none" opacity=".7" stroke="#2db58b" strokeWidth="5" />
            <path
              d="M98 197c3-17 25-26 62-26 34 0 59 12 62 26 3 16-24 29-62 29-39 0-65-14-62-29Z"
              fill={`url(#${tummy})`}
            />

            <g className={styles.leftArm}>
              <path
                d="M57 156c-10-7-17-5-21 0l3 5c-9-1-14 4-14 10l5 3c-7 3-8 10-3 13 7 5 20 5 34-3"
                fill="#70db91"
                stroke="#2a1945"
                strokeWidth="4"
              />
              <path d="M34 165q6-1 11 3m-11 10q7-2 13 0" fill="none" stroke="#36aa80" strokeWidth="2.5" />
            </g>
            <g className={styles.rightArm}>
              <path
                d="M263 156c10-7 17-5 21 0l-3 5c9-1 14 4 14 10l-5 3c7 3 8 10 3 13-7 5-20 5-34-3"
                fill="#70db91"
                stroke="#2a1945"
                strokeWidth="4"
              />
              <path d="M286 165q-6-1-11 3m11 10q-7-2-13 0" fill="none" stroke="#36aa80" strokeWidth="2.5" />
            </g>

            <ellipse cx="77" cy="155" fill="#f58796" rx="13.5" ry="6.5" transform="rotate(-7 77 155)" />
            <ellipse cx="242" cy="155" fill="#f58796" rx="13.5" ry="6.5" transform="rotate(7 242 155)" />
            <path d="M67 143h.1m8-8h.1m8 9h.1m154 0h.1m8-9h.1m8 8h.1" fill="none" stroke="#39b581" strokeWidth="5" />

            <g className={styles.openEyes}>
              <path d="M92 66q11-8 25-5m86 0q14-3 25 5" fill="none" stroke="#2a1945" strokeWidth="3.9" />
              <ellipse cx="120" cy="111" fill="#fff9e9" rx="39" ry="42" stroke="#2a1945" strokeWidth="4.4" />
              <ellipse cx="200" cy="111" fill="#fff9e9" rx="39" ry="42" stroke="#2a1945" strokeWidth="4.4" />
              <g className={styles.pupils}>
                <ellipse cx="122" cy="120" fill="#2a1945" rx="18" ry="22" />
                <ellipse cx="199" cy="120" fill="#2a1945" rx="18" ry="22" />
                <circle cx="116" cy="112" fill="#fff" r="6" />
                <circle cx="193" cy="112" fill="#fff" r="6" />
                <circle cx="128" cy="126" fill="#fff" r="2.4" />
                <circle cx="205" cy="126" fill="#fff" r="2.4" />
              </g>
            </g>

            <g className={styles.starEyes} stroke="#2a1945" strokeWidth="4.2">
              <ellipse cx="120" cy="111" fill="#fff9e9" rx="39" ry="42" />
              <ellipse cx="200" cy="111" fill="#fff9e9" rx="39" ry="42" />
              <path d="m120 86 7 17 18 1-14 11 4.5 18-15.5-10-15.5 10 4.5-18-14-11 18-1Z" fill="#ffda75" />
              <path d="m200 86 7 17 18 1-14 11 4.5 18-15.5-10-15.5 10 4.5-18-14-11 18-1Z" fill="#ffda75" />
            </g>

            <g className={styles.squint} fill="none" stroke="#2a1945" strokeWidth="5">
              <path d="M91 112q16-5 39 12m60 0q23-17 39-12" />
              <path d="M101 94l26 7m66 0 26-7" strokeWidth="4" />
            </g>

            <g className={styles.openMouth}>
              <path
                d="M113 155c9-9 26-13 47-13s39 4 48 13c15 20-11 46-48 46-38 0-62-26-47-46Z"
                fill="#462456"
                stroke="#2a1945"
                strokeWidth="4.5"
              />
              <path d="M124 152l11-4-3 12q-3 4-6 0Zm61-4 11 4-2 8q-3 4-6 0Z" fill="#fff9e9" />
              <path d="M134 193c8-10 44-11 52 0-13 7-39 7-52 0Z" fill="#f480aa" />
            </g>
            <g className={styles.grin}>
              <path d="M105 156q55 14 110 0c-6 21-24 32-55 32-30 0-49-11-55-32Z" fill="#462456" stroke="#2a1945" strokeWidth="4.5" />
              <path d="M121 160l11 2-4 6q-2 2-4-1Zm67 2 11-2-3 7q-2 3-4 1Z" fill="#fff9e9" />
              <path d="M134 182c8-12 43-12 52 0-13 5-39 6-52 0Z" fill="#f480aa" />
            </g>
            <path className={styles.grimace} d="M141 167q11-10 22-5 9 6 17 0" fill="none" stroke="#2a1945" strokeWidth="5" />
            {cookieEffect && (
              <g className={cookieEffect} data-munch-cookie="">
                <path
                  d="M-14-5q-1-4 4-4l2-2 4 1 4-1 4 1 4-1 2 2q5 0 4 4l1 3-1 3 1 3q1 4-4 4l-3 2-4-1-4 1-4-1-4 1-3-2q-5 0-4-4l-1-3 1-3Z"
                  fill="#ffdb8a"
                  stroke="#3b254b"
                  strokeWidth="2.2"
                />
                <path d="M-11 5q11 3 22 0" fill="none" stroke="#e7a658" strokeWidth="1.6" />
                <path d="M-8-4h.1m6 4h.1m5-5h.1m4 5h.1" fill="none" stroke="#a9673d" strokeWidth="1.9" />
              </g>
            )}
          </g>

          {reaction === "correct" && <Particles celebrate particles={celebration} />}
          {reaction === "wrong" && <Particles celebrate={false} particles={crumbs} />}
        </g>
      </svg>
    </div>
  );
}
