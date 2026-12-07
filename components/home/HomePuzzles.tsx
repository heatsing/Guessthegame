"use client";

import type { FormEvent } from "react";

import { useGameRound } from "@/components/play/useGameRound";
import { answerReasoning } from "@/lib/play/reasoning";
import type { PublicRound } from "@/lib/play/types";

import styles from "./HomePuzzles.module.css";

function PondFrog() {
  return (
    <svg viewBox="0 0 226 92" aria-hidden="true" focusable="false">
      <ellipse cx="111" cy="70" rx="106" ry="18" fill="#83e1d9" />
      <path d="M36 74c-31-11-5-21 30-22m97 27c35-1 56-12 32-20M53 81c17 5 46 6 62 5" fill="none" stroke="#f4fffb" strokeLinecap="round" strokeWidth="2.5" />
      <g stroke="#28163f" strokeLinejoin="round" strokeWidth="3">
        <path d="M171 63c-15 18-110 21-129 7-18-14 18-23 58-23 26 0 55 3 71 10l-29 6Z" fill="#49bd58" />
        <path d="M168 59c-14 14-105 20-125 7-17-12 18-24 58-24 20 0 50 5 67 10l-30 7Z" fill="#a5ed5c" />
        <path d="M56 56c10-5 25-6 38-7" fill="none" stroke="#e2ff94" strokeLinecap="round" strokeWidth="4" />
        <path d="M102 48c5-12 22-19 50-20 29-2 49 9 57 23l-8 17c-12 0-22-5-35-10-20-6-45 0-64-10Z" fill="#6ddd59" />
        <path d="M115 40c-14-17-2-35 14-35 13 0 22 11 22 24 5-13 17-22 30-18 16 4 22 20 15 32-7 15-23 13-38 3-18 6-34 7-43-6Z" fill="#62d853" />
        <circle cx="130" cy="27" r="16" fill="#fffef7" />
        <circle cx="177" cy="32" r="17" fill="#fffef7" />
        <circle cx="132" cy="30" r="9" fill="#28163f" />
        <circle cx="174" cy="34" r="9" fill="#28163f" />
        <circle cx="129" cy="27" r="3.3" fill="#fff" stroke="none" />
        <circle cx="171" cy="31" r="3.3" fill="#fff" stroke="none" />
        <path d="M91 46c1-8 13-10 22-4 6 4 6 10 2 12-2 1-4-1-5-4-1 6-7 7-9 0-3 5-10 3-10-4Zm93 10c3-8 14-9 22-5 6 4 9 11 3 13-3 1-5-1-7-4 0 6-6 7-9 1-3 4-10 2-9-5Z" fill="#70df5d" />
      </g>
      <path d="m67 15 9 9m7-17 4 12m-29 9 12 3" fill="none" stroke="#efbd20" strokeLinecap="round" strokeWidth="4" />
    </svg>
  );
}

function CinemaSnacks() {
  return (
    <svg viewBox="0 0 226 100" aria-hidden="true" focusable="false">
      <ellipse cx="111" cy="85" rx="102" ry="9" fill="#d7bff2" />
      <g stroke="#28163f" strokeLinejoin="round" strokeWidth="3">
        <path d="M39 39c-10-1-11-9-4-13 0-7 7-10 12-6 1-8 10-11 17-5 0-10 13-12 19-5 7-5 16 0 18 8 8-2 16 3 15 10 6 2 9 10 2 14Z" fill="#fff1b4" />
        <path d="M37 39h79l-9 43c-22 7-39 7-61 0Z" fill="#fff9f0" />
        <path d="m42 42 10 1 8 43-10-3Zm21 1h10l3 44-10-1Zm21 0h10l-5 43-10 1Zm21-1 8-1-8 42-9 2Z" fill="#f15e64" stroke="none" />
        <path d="M47 31c3-4 10-5 14 0m13-13c4-3 10-2 13 3m7 11c4-4 10-3 13 2" fill="none" stroke="#e5b763" strokeLinecap="round" strokeWidth="2.3" />
        <path d="m111 55 29-13c3-2 7-1 9 3l3 7-6 3-4-5-26 13Zm66 6 27-15c4-3 8-1 9 3l2 9-6 3-4-5-25 13Z" fill="#4f3d65" />
        <path d="M112 57c10-3 23 1 36 3l13 1c14-3 27-4 37-2 4 1 6 4 5 8l-4 16c-1 4-4 6-8 7l-23-1c-7 0-10-4-12-11l-5-1c-3 6-6 10-14 11l-21-3c-6-1-9-3-9-9l2-13c0-3 1-5 3-6Z" fill="#382c53" />
        <path d="m116 63 22 3c3 0 4 2 3 5l-3 8c-1 2-3 3-6 3l-16-2c-3-1-4-2-4-5l1-9c0-2 1-3 3-3Z" fill="#46b8ef" strokeWidth="2" />
        <path d="M166 67c8-2 17-3 25-2 4 0 5 2 4 5l-3 10c-1 2-2 3-5 3l-17-1c-3 0-5-1-6-4l-1-7c0-2 1-3 3-4Z" fill="#fa737d" strokeWidth="2" />
        <path d="M13 75c-7 0-8-7-2-10 0-4 5-6 9-3 4-4 10-1 10 3 8 1 7 8 1 10Z" fill="#fff0ac" />
      </g>
      <path d="m121 69 6 1m39 2 7-1" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="2" opacity=".68" />
      <path d="m166 12-4 11m19-9-8 11m20 1-11 6" fill="none" stroke="#f68297" strokeLinecap="round" strokeWidth="4" />
    </svg>
  );
}

function HomePuzzle({ initialRound, logic = false }: { initialRound: PublicRound | null; logic?: boolean }) {
  const gameSlug = logic ? "yes-or-no" : "guess-the-movie";
  const id = logic ? "quick-guess" : "movie-night";
  const { state, pending, notice, canAdvance, act, updateInput, startOver, refs } = useGameRound({
    gameSlug, initialRound, storageScope: "home",
  });
  const { questionHeading, resultHeading, inputElement, firstChoice, lastHint } = refs;
  const { round, result, expired } = state;
  const waiting = pending !== null;
  const retrying = state.lastAccuracy !== null;
  const reason = result && answerReasoning(round?.prompt ?? "", result.explanation);
  const skipped = result?.outcome === "skipped" || result?.outcome === "revealed";
  const answer = typeof result?.answer === "boolean" ? (result.answer ? "Yes" : "No") : result?.answer;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void act("check");
  }

  return (
    <section id={id} className={styles.panel} data-game={gameSlug} aria-labelledby={`${id}-title`}>
      <div className={styles.heading}>
        <h2 id={`${id}-title`}>{logic ? "Quick Guess" : "Movie Night"}</h2>
        <span className={styles.illustration}>{logic ? <PondFrog /> : <CinemaSnacks />}</span>
      </div>

      {round ? (
        <h3 id={`${id}-prompt`} className={styles.prompt} ref={questionHeading} tabIndex={-1}>
          {round.prompt}
        </h3>
      ) : (
        <p className={styles.prompt}>This puzzle is temporarily unavailable.</p>
      )}

      {round && !result && !expired && (logic ? (
        <div className={styles.choices} role="group" aria-labelledby={`${id}-prompt`}>
          <button className={styles.yes} type="button" disabled={waiting} ref={firstChoice} onClick={() => void act("check", true)}>Yes</button>
          <button className={styles.no} type="button" disabled={waiting} onClick={() => void act("check", false)}>No</button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit}>
          <label className={styles.srOnly} htmlFor="movie-night-guess">Movie title</label>
          <input
            id="movie-night-guess"
            ref={inputElement}
            aria-describedby={`${id}-prompt`}
            autoComplete="off"
            maxLength={200}
            placeholder="Movie title"
            required
            readOnly={waiting}
            value={state.input}
            onChange={event => updateInput(event.target.value)}
          />
          <button className={styles.check} type="submit" disabled={waiting}>
            {pending?.action === "check" ? "Checking…" : "Check guess"}
          </button>
        </form>
      ))}

      <p className={styles.status} role="status">
        {notice || (expired ? "This puzzle has expired." : !result && retrying
          ? state.lastAccuracyMessage || "Not quite. Try again."
          : logic && pending?.action === "check" ? "Checking…" : "")}
      </p>

      {!result && !expired && state.hints.length > 0 && (
        <ol className={styles.hints} aria-label="Hints">
          {state.hints.map((hint, index) => (
            <li key={index} ref={index === state.hints.length - 1 ? lastHint : undefined} tabIndex={-1}>
              <strong>Clue {index + 1}</strong> {hint}
            </li>
          ))}
        </ol>
      )}

      {result && !expired && (
        <div className={styles.result}>
          <h3 ref={resultHeading} tabIndex={-1}>{answer}</h3>
          <p className={styles.resultStatus}>{skipped ? "Answer revealed" : result.outcome === "assisted"
            ? "Correct with a hint!" : result.outcome === "incorrect" ? "Not quite" : "Correct!"}</p>
          {reason && reason.clues.length > 0 && (
            <blockquote>{reason.clues.map(clue => <q key={clue}>{clue}</q>)}</blockquote>
          )}
          {reason?.explanation && <p>{reason.explanation}</p>}
        </div>
      )}

      <div className={styles.actions}>
        {canAdvance && (
          <button type="button" className={styles.check} disabled={waiting} onClick={() => void act("next")}>
            {pending?.action === "next" ? "Loading…" : logic ? "Next puzzle" : "Next movie"}
          </button>
        )}
        {round && !result && !expired && retrying && (
          <>
            {!state.hintsExhausted && <button type="button" disabled={waiting} onClick={() => void act("hint")}>Show hint</button>}
            {!logic && <button type="button" disabled={waiting} onClick={() => void act("reveal")}>Reveal answer</button>}
          </>
        )}
        {(expired || !round || (result && !canAdvance)) && (
          <button type="button" onClick={startOver}>Try another puzzle</button>
        )}
      </div>
      {round && <noscript><p className={styles.status}>Enable JavaScript to check your answer.</p></noscript>}
    </section>
  );
}

export function HomePuzzles({ quickRound, movieRound }: { quickRound: PublicRound | null; movieRound: PublicRound | null }) {
  return (
    <div className={styles.panels}>
      <HomePuzzle initialRound={quickRound} logic />
      <HomePuzzle initialRound={movieRound} />
    </div>
  );
}
