"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Pip } from "@/components/home/Pip";
import { COLOR_STAGES, COLOR_VIEW_MS, colorStage, hsl, type Color, type ColorResult, type ColorView } from "@/lib/color/model";

import styles from "./ColorPlayer.module.css";

type Phase = "ready" | "watch" | "match" | "result" | "finished";

const neutralPip = { hue: 93, saturation: 47, lightness: 56 };

function savedScores(key: string) {
  try {
    const scores: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (Array.isArray(scores) && scores.every((score) => (
      Number.isInteger(score) && score >= 0 && score <= 100
    ))) return scores.slice(0, COLOR_STAGES) as number[];
  } catch {
    // A private browsing session can disable storage while the game still plays.
  }
  return [];
}

async function sendColorAction<T>(data: object): Promise<T> {
  const response = await fetch("/api/color", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const reply = await response.json();
  if (!response.ok) throw new Error(reply.message);
  return reply;
}

function colorDescription(color: Color) {
  return `Hue ${color.hue} degrees, saturation ${color.saturation} percent, lightness ${color.lightness} percent.`;
}

function sliderTrack(key: keyof Color, color: Color) {
  if (key === "hue") {
    return "linear-gradient(90deg, #f33, #ff3, #3f3, #3ff, #33f, #f3f, #f33)";
  }
  return `linear-gradient(90deg, ${hsl({ ...color, [key]: 0 })}, ${hsl({ ...color, [key]: 100 })})`;
}

export function ColorPlayer({ date, archived = false }: { date: string; archived?: boolean }) {
  const key = `guess-the-color:${date}`;
  const [phase, setPhase] = useState<Phase>("ready");
  const [scores, setScores] = useState<number[]>([]);
  const [guess, setGuess] = useState(neutralPip);
  const [leaf, setLeaf] = useState<Color | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const requestPending = useRef(false);
  const focusReady = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstSlider = useRef<HTMLInputElement>(null);
  const stage = Math.min(phase === "result" ? scores.length : scores.length + 1, COLOR_STAGES);
  const { prompt, controls } = colorStage(stage);
  const total = scores.reduce((sum, score) => sum + score, 0);

  useEffect(() => {
    // Read browser progress after hydration and leave the initial server HTML stable.
    const restore = window.setTimeout(() => {
      const previous = savedScores(key);
      setScores(previous);
      if (previous.length === COLOR_STAGES) setPhase("finished");
      setReady(true);
    }, 0);
    return () => window.clearTimeout(restore);
  }, [key]);

  useEffect(() => {
    if (phase === "watch") {
      heading.current?.focus();
      const timer = window.setTimeout(() => {
        setLeaf(null);
        setPhase("match");
      }, COLOR_VIEW_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "match") firstSlider.current?.focus();
    if (phase === "result" || phase === "finished") heading.current?.focus();
    if (phase === "ready" && focusReady.current) {
      focusReady.current = false;
      heading.current?.focus();
    }
  }, [phase]);

  async function showLeaf() {
    if (requestPending.current) return;
    requestPending.current = true;
    setPending(true);
    setError("");
    try {
      const view = await sendColorAction<ColorView>({ action: "start", date, stage });
      setGuess(view.initial);
      setLeaf(view.leaf);
      setPhase("watch");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open the leaf. Try again.");
    } finally {
      setPending(false);
      requestPending.current = false;
    }
  }

  async function submitGuess() {
    if (requestPending.current) return;
    requestPending.current = true;
    setPending(true);
    setError("");
    try {
      const result = await sendColorAction<ColorResult>({ action: "check", date, stage, guess });
      const updated = [...scores, result.score];
      setScores(updated);
      setLeaf(result.leaf);
      setPhase("result");
      try {
        sessionStorage.setItem(key, JSON.stringify(updated));
      } catch {
        // Completion still counts within this mounted game when storage is unavailable.
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not check the color. Try again.");
    } finally {
      setPending(false);
      requestPending.current = false;
    }
  }

  function nextStage() {
    setLeaf(null);
    setGuess(neutralPip);
    if (scores.length === COLOR_STAGES) {
      setPhase("finished");
      return;
    }
    focusReady.current = true;
    setPhase("ready");
  }

  return (
    <section className={styles.game} aria-labelledby="color-game-title">
      <div className={styles.topBar}>
        <h1 id="color-game-title">Guess the Color</h1>
        <div className={styles.progress}>
          <span>{phase === "finished" ? "Finished" : `${stage} / ${COLOR_STAGES}`}</span>
          <span className={styles.dots} aria-hidden="true">
            {Array.from({ length: COLOR_STAGES }, (_, index) => (
              <i key={index} data-done={index < scores.length} data-current={index + 1 === stage} />
            ))}
          </span>
        </div>
      </div>

      <div className={styles.scene}>
        <h2 ref={heading} tabIndex={-1} className={styles.stageHeading}>
          {phase === "watch" ? "Remember the leaf" : phase === "match" ? "Change Pip’s color" :
            phase === "result" ? `Stage score: ${scores.at(-1)} / 100` : phase === "finished" ?
              "Daily challenge complete" : prompt}
        </h2>
        <div className={styles.garden}>
          <div className={styles.leaf} data-visible={leaf !== null} style={leaf ? { backgroundColor: hsl(leaf) } : undefined} aria-hidden="true" />
          {phase !== "watch" && <Pip color={hsl(guess)} className={styles.pip} />}
          <div className={styles.branch} aria-hidden="true" />
        </div>
        {phase === "watch" && leaf && <p className="sr-only" role="status">{colorDescription(leaf)}</p>}
      </div>

      <div className={styles.panel}>
        {phase === "ready" && (
          <>
            <ol className={styles.steps}>
              <li><b aria-hidden="true">◉</b>Remember the leaf</li>
              <li><b aria-hidden="true">≋</b>Change Pip’s color</li>
              <li><b aria-hidden="true">✦</b>Blend in to win</li>
            </ol>
            <button type="button" className={styles.action} onClick={showLeaf} disabled={!ready || pending}>
              {pending ? "Opening the leaf…" : "Show the leaf for 3 seconds"}
            </button>
          </>
        )}
        {phase === "watch" && (
          <div className={styles.timer} aria-hidden="true"><span /></div>
        )}
        {phase === "match" && (
          <form className={styles.controls} onSubmit={(event) => { event.preventDefault(); void submitGuess(); }}>
            <fieldset disabled={pending}>
              <legend className="sr-only">Adjust Pip’s color</legend>
              {controls.map(({ key, label, max, unit }, index) => (
                <label key={key} className={styles.sliderLabel}>
                  <span>{label} <output>{guess[key]}{unit}</output></span>
                  <input
                    ref={index === 0 ? firstSlider : undefined}
                    type="range"
                    min={0}
                    max={max}
                    value={guess[key]}
                    aria-label={label}
                    aria-valuetext={`${guess[key]} ${key === "hue" ? "degrees" : "percent"}`}
                    style={{ backgroundImage: sliderTrack(key, guess) }}
                    onChange={(event) => setGuess({ ...guess, [key]: Number(event.currentTarget.value) })}
                  />
                </label>
              ))}
            </fieldset>
            <button type="submit" className={styles.action} disabled={pending}>{pending ? "Checking…" : "Check color"}</button>
          </form>
        )}
        {phase === "result" && leaf && (
          <>
            <div className={styles.comparison}>
              <div><span style={{ backgroundColor: hsl(guess) }} aria-hidden="true" />Pip <span className="sr-only">{colorDescription(guess)}</span></div>
              <div><span style={{ backgroundColor: hsl(leaf) }} aria-hidden="true" />Leaf <span className="sr-only">{colorDescription(leaf)}</span></div>
            </div>
            <button type="button" className={styles.action} onClick={nextStage}>
              {stage === COLOR_STAGES ? "See your score" : "Next stage"}
            </button>
          </>
        )}
        {phase === "finished" && (
          <div className={styles.finished}>
            <p><strong>{total} / {COLOR_STAGES * 100}</strong> points</p>
            {archived ? <Link href="/archive" prefetch={false}>Choose another day</Link> : (
              <>
                <p>Come back tomorrow for four new leaves.</p>
                <Link href="/#games">Explore more guessing games</Link>
              </>
            )}
          </div>
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <p className={styles.tally}>{archived ? "Score" : "Today’s score"} <strong>{total} / {COLOR_STAGES * 100}</strong></p>
    </section>
  );
}
