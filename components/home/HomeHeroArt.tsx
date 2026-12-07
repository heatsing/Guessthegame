"use client";

import { useState } from "react";

import { ColorHeroArt } from "./Pip";
import styles from "./HomeHeroArt.module.css";

export function HomeHeroArt() {
  const [hue, setHue] = useState(187);

  return (
    <div className={styles.heroArt}>
      <ColorHeroArt hue={hue - 80} className={styles.illustration} />
      <label className={styles.colorControl}>
        <span className="sr-only">Change Pip’s color</span>
        <input
          type="range"
          min={0}
          max={359}
          value={hue}
          onChange={event => setHue(Number(event.currentTarget.value))}
        />
      </label>
    </div>
  );
}
