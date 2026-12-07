"use client";

import { useId } from "react";

import { useArtVisibility } from "./useArtVisibility";
import styles from "./Pip.module.css";

type PipColours = { color?: string; hue?: number; sat?: number; light?: number };
type PipProps = PipColours & { className?: string; variant?: "hero" | "game" };

function PipDrawing({
  color, hue = 107, sat = 83, light = 66, variant = "game",
}: PipProps) {
  const id = useId();
  const gradient = `${id}-jungle-pip`;
  const skin = color ?? (variant === "hero" ? `url(#${gradient})` : `hsl(${hue} ${sat}% ${light}%)`);

  return (
    <g className={styles.pipDrawing} stroke="#252039" strokeLinejoin="round" strokeLinecap="round">
      {variant === "hero" && !color && (
        <defs>
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="29" x2="331" y1="137" y2="99">
            <stop stopColor={`hsl(${hue + 83} 91% 55%)`} />
            <stop offset=".33" stopColor={`hsl(${hue + 46} 89% 57%)`} />
            <stop offset=".68" stopColor={`hsl(${hue - 18} 92% 63%)`} />
            <stop offset="1" stopColor={`hsl(${hue} 80% 67%)`} />
          </linearGradient>
        </defs>
      )}
      <g className={styles.tail}>
        <path
          d="M156 125c-14 33-53 52-87 51-37-1-62-26-58-56 3-29 27-51 54-49 29 2 47 24 43 43-3 14-16 24-31 22-14-2-21-10-20-20 0-7 6-12 12-12"
          fill={skin}
          strokeWidth="5"
        />
        <path d="M22 120c1-20 20-38 40-39m7 0 7 2" fill="none" opacity=".53" stroke="#fffde5" strokeWidth="4.5" />
        <path d="M60 154c18 10 51 2 68-12" fill="none" stroke="#25354b" strokeWidth="5" opacity=".16" />
      </g>
      <g fill={skin} strokeWidth="4.8">
        <path d="m94 105 1-21 26 7m7-13 5-25 26 12m-4-4 15-24 26 20m-6-3 21-25 22 23m-2 1 24-15 16 23" />
        <path d="M93 136c1-32 14-56 42-70 28-15 68-20 101-10 32 10 51 33 51 62 0 36-31 56-77 60-45 4-95-7-117-42Z" />
        <path d="M220 91c-5-11-3-23 3-34 3-16 12-24 20-21 10 4 14 19 14 22 35-7 59 7 74 25 13 17 22 33 18 49-5 24-36 39-70 33-28-4-51-22-53-44-1-13 3-15-6-30Z" />
      </g>
      <path d="M104 125c25 30 86 46 124 26-15 18-38 24-71 21-25-3-43-11-52-24Z" fill="#1f474e" stroke="none" opacity=".15" />
      <path d="M114 100q15-22 37-29m8-2 10-2m58-7q3-11 10-15m88 45q13 10 14 21" fill="none" stroke="#fffce6" strokeWidth="5" opacity=".5" />
      <path d="M122 116h.1m11 7h.1m13-13h.1m27 2h.1m9 13h.1m18-18h.1" fill="none" stroke="#24584f" strokeWidth="8" opacity=".23" />
      <path d="M145 72c-10 10-7 24 0 31 8 6 13 1 12-6l-5-29m17-4c-6 10-3 22 4 26 6 3 10-1 9-5l-3-22" fill="#235452" stroke="none" opacity=".18" />
      <path d="M232 145c10 11 26 16 40 17" fill="none" stroke="#1c5b47" strokeWidth="3.4" opacity=".33" />
      <ellipse cx="250" cy="127" rx="10" ry="5.2" fill="#ffa2aa" stroke="none" transform="rotate(7 250 127)" />
      <ellipse cx="334" cy="119" rx="8.4" ry="4.6" fill="#ffa2aa" stroke="none" transform="rotate(-12 334 119)" />

      <g className={styles.eyes}>
        <circle cx="251" cy="88" r="25" fill="#fdf8e9" strokeWidth="4.6" />
        <circle cx="302" cy="82" r="26" fill="#fdf8e9" strokeWidth="4.6" />
        <circle cx="258" cy="91" r="12.1" fill="#2b1a46" stroke="none" />
        <circle cx="310" cy="86" r="12.6" fill="#2b1a46" stroke="none" />
        <circle cx="253.5" cy="87" r="4.6" fill="#fff" stroke="none" />
        <circle cx="305.5" cy="82" r="4.7" fill="#fff" stroke="none" />
        <circle cx="262" cy="95" r="2.1" fill="#fff" stroke="none" />
        <circle cx="314.5" cy="90.5" r="2.1" fill="#fff" stroke="none" />
      </g>
      <path d="M263 127q28 14 54-4c-4 16-13 23-25 24-12 1-22-6-29-20Z" fill="#392441" strokeWidth="3.3" />
      <path d="M279 142q10-9 22-1-9 6-22 1Z" fill="#f189a8" stroke="none" />
      <path d="M322 107l2-1" strokeWidth="3.2" />

      <path
        d="M129 155q14-2 24 4l-3 12c7 2 10 7 7 11-3 4-10 2-14-1-2 7-7 9-11 5l-2-4c-5 5-11 5-14 0-2-4 1-8 7-12Zm115 0q14-2 24 4l-3 12c7 2 10 7 7 11-3 4-10 2-14-1-2 7-7 9-11 5l-2-4c-5 5-11 5-14 0-2-4 1-8 7-12Z"
        fill={skin}
        strokeWidth="4.6"
      />
      <path d="M128 162l13 1m102-1 13 1" stroke="#fffce8" fill="none" opacity=".5" strokeWidth="3" />
    </g>
  );
}

export function Pip({ className, variant = "game", ...colours }: PipProps) {
  const ref = useArtVisibility();
  return (
    <div aria-hidden="true" className={className ? `${styles.pip} ${className}` : styles.pip} data-in-view="false" data-pip="" ref={ref}>
      <svg focusable="false" height="200" viewBox="0 0 360 200" width="360">
        <PipDrawing {...colours} variant={variant} />
      </svg>
    </div>
  );
}

function Leaf({ transform, color, vein }: { transform: string; color: string; vein: string }) {
  return (
    <g transform={transform}>
      <path d="M1 1c-20-11-32-45-20-75 26 9 43 39 20 75Z" fill={color} stroke={vein} strokeWidth="2.5" />
      <path d="M1 0c0-26-6-44-13-61m12 41c-5-5-11-9-17-12" fill="none" stroke={vein} strokeWidth="2.1" strokeLinecap="round" />
    </g>
  );
}

function HeroBug() {
  return (
    <g className={styles.heroBug} stroke="#282039" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
      <path className={styles.wing} d="M569 64c-12-22-26-14-20-1 4 6 11 10 21 11 2-6 6-17 15-18 10 0 8 12-3 20Z" fill="#fff8ed" />
      <ellipse cx="576" cy="83" rx="19" ry="16" fill="#ff8a74" transform="rotate(18 576 83)" />
      <ellipse cx="559" cy="81" rx="10" ry="11" fill="#2b1a42" />
      <path d="M554 72q-3-7-8-7m8 24-4 6m13-2 2 6m7-25 13 14" fill="none" />
      <circle cx="579" cy="78" fill="#2b1a42" r="3.4" stroke="none" />
      <circle cx="586" cy="88" fill="#2b1a42" r="3.2" stroke="none" />
      <circle cx="574" cy="92" fill="#2b1a42" r="3.1" stroke="none" />
      <circle cx="554" cy="79" fill="#fff" r="2" stroke="none" />
      <circle cx="537" cy="77" fill="#b9e9ed" r="13.5" />
      <path d="M532 72q4-5 8-3" fill="none" opacity=".85" stroke="#fff" strokeWidth="3" />
      <path d="m547 86 10 11" strokeWidth="6.5" />
    </g>
  );
}

export function ColorHeroArt({ className, ...colours }: PipColours & { className?: string }) {
  const ref = useArtVisibility();
  return (
    <div aria-hidden="true" className={className ? `${styles.heroArt} ${className}` : styles.heroArt} data-in-view="false" data-color-hero-art="" ref={ref}>
      <svg focusable="false" height="224" viewBox="0 0 680 224" width="680">
        <g opacity=".48">
          <Leaf transform="translate(98 190) rotate(-72) scale(1.25)" color="#a5e6bc" vein="#6abf9f" />
          <Leaf transform="translate(112 181) rotate(25) scale(1.45)" color="#a5e6bc" vein="#6abf9f" />
          <Leaf transform="translate(544 214) rotate(-55) scale(1.55)" color="#a5e6bc" vein="#6abf9f" />
          <Leaf transform="translate(613 190) rotate(30) scale(1.7)" color="#a5e6bc" vein="#6abf9f" />
        </g>
        <g className={styles.leftLeaves}>
          <Leaf transform="translate(112 167) rotate(-63) scale(1.43)" color="#5bcc9d" vein="#2ba38d" />
          <Leaf transform="translate(125 163) rotate(-8) scale(1.91)" color="#28b595" vein="#1a8d7d" />
          <Leaf transform="translate(127 147) rotate(34) scale(1.89)" color="#48c39b" vein="#219c86" />
          <Leaf transform="translate(125 164) rotate(59) scale(1.51)" color="#36b695" vein="#1c947f" />
        </g>
        <path d="M14 188c116-25 205-28 312-22 136 11 216-3 339-30l15 28c-104 32-218 39-349 29-132-10-226 1-313 20Z" fill="#be7849" stroke="#653b3b" strokeWidth="4.6" strokeLinejoin="round" />
        <path d="M23 191c85-17 178-30 296-21 130 10 223-1 342-31l7 9c-101 25-201 41-344 30-110-9-212 0-301 20Z" fill="#df9b65" />
        <path d="M78 190q26-9 58-9m82-4 26 1m180 7q16 2 37 0m74-6 20-4m53-11q14-4 24-6" fill="none" stroke="#9e583e" strokeWidth="3.3" strokeLinecap="round" />
        <g transform="translate(148 -14) scale(1.035)">
          <PipDrawing {...colours} variant="hero" />
        </g>
        <g transform="translate(-6 -8)"><HeroBug /></g>
        <g className={styles.heroGlints} fill="#ffdc64" stroke="#2e2047" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M234 29q0 10 10 12-8 1-10 13-1-10-11-12 10-2 11-13Z" />
          <path d="M525 113q1 7 7 9-6 1-7 9-1-8-8-9 7-2 8-9Z" />
        </g>
        <path d="m522 54-7-5m14 2-3-9" fill="none" stroke="#f2b946" strokeWidth="4.9" strokeLinecap="round" />
        <g className={styles.rightLeaves}>
          <Leaf transform="translate(642 217) rotate(-57) scale(1.7)" color="#3aba94" vein="#178e79" />
          <Leaf transform="translate(651 195) rotate(-26) scale(1.72)" color="#36be95" vein="#208f7b" />
          <Leaf transform="translate(666 211) rotate(23) scale(1.75)" color="#24ac88" vein="#19816e" />
          <Leaf transform="translate(633 220) rotate(-68) scale(1.23)" color="#61ca8f" vein="#219d80" />
          <Leaf transform="translate(632 -17) rotate(154) scale(1.15)" color="#35ba97" vein="#1c907c" />
          <Leaf transform="translate(641 -19) rotate(-149) scale(1.27)" color="#26ad8f" vein="#178877" />
        </g>
        <g>
          <Leaf transform="translate(53 241) rotate(-49) scale(1)" color="#3fbf9d" vein="#209b83" />
          <Leaf transform="translate(62 239) rotate(11) scale(1.05)" color="#2eb995" vein="#1d987e" />
          <Leaf transform="translate(65 243) rotate(48) scale(1.08)" color="#58ce9d" vein="#279f83" />
        </g>
      </svg>
    </div>
  );
}
