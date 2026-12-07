"use client";

import { useRef, useState, type FormEvent } from "react";

import { canRevealAndContinue } from "@/lib/play/result";

import styles from "./GamePlayer.module.css";
import { MunchMonster, type MunchReaction } from "./MunchMonster";
import { Accuracy, RoundFeedback } from "./RoundFeedback";
import { useCookieDrag } from "./useCookieDrag";
import { useGameRound, type GameRoundOptions, type RoundGuess } from "./useGameRound";
import { useMunchRewards, type MunchFeedback } from "./useMunchRewards";

function CookieIcon() {
  return (
    <svg viewBox="0 0 26 26" aria-hidden="true" focusable="false" className={styles.cookieIcon}>
      <path d="M22 9.6c.2 1 .9 1.7 1.8 1.9A11.1 11.1 0 1 1 13.3 2c.2 2.5 2 4 4.2 3.5.2 2.1 2 3.7 4.5 4.1Z" fill="#f3b866" stroke="#633926" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8.1 7.1h.1m-3 6.3h.1m6.8-1.9h.1m5.8 2.8h.1m-9.9 4.1h.1m5.4 2.1h.1" stroke="#633926" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

const cookieShape = "M14 8" + "q5 -4 10 0".repeat(24) + "Q264 6 265 15"
  + "q4 4 0 8".repeat(6) + "Q264 74 254 74"
  + "q-5 4 -10 0".repeat(24) + "Q4 74 4 63"
  + "q-4 -4 0 -8".repeat(6) + "Q4 6 14 8Z";

function CookieFrame() {
  return (
    <svg viewBox="0 0 270 84" preserveAspectRatio="none" className={styles.cookieFrame} aria-hidden="true" focusable="false">
      <path d={cookieShape} transform="translate(0 4)" className={styles.cookieEdge} />
      <path d={cookieShape} className={styles.cookieTop} />
      <rect x="14" y="13" width="242" height="54" rx="7" className={styles.cookiePricks} />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.starIcon}>
      <path d="m12 2 2.9 6.1 6.7 1-4.8 4.7 1.1 6.7-5.9-3.2-5.9 3.2 1.1-6.7L2.4 9.1l6.7-1Z" fill={filled ? "#ffd266" : "#e9d9ff"} stroke={filled ? "#63406f" : "#9e83bb"} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.soundIcon} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9h4l5-4v14l-5-4H3Z" />
      {on ? <path d="M16 9a4 4 0 0 1 0 6m3-8a7 7 0 0 1 0 10" /> : <path d="m16 9 5 6m0-6-5 6" />}
    </svg>
  );
}

type Feedback = { roundId: string; kind: MunchFeedback; counter: number; stars: number };

export function GamePlayer({ gameName, ...options }: GameRoundOptions & { gameName: string }) {
  const { gameSlug } = options;
  const rewards = useMunchRewards(gameSlug);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [tried, setTried] = useState<{ roundId: string; ids: string[] } | null>(null);
  const [preferredMode, setPreferredMode] = useState<"pick" | "type">("pick");
  const feedTarget = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const feedbackSequence = useRef(0);

  function react(roundId: string, kind: MunchFeedback, guess?: RoundGuess) {
    const stars = rewards.record(roundId, kind);
    setFeedback({ roundId, kind, counter: ++feedbackSequence.current, stars });
    if (kind === "wrong" && typeof guess === "object") {
      setTried(previous => ({
        roundId,
        ids: [...(previous?.roundId === roundId ? previous.ids : []), guess.choiceId],
      }));
    }
  }

  const {
    state, pending, notice, canAdvance, retryNumber, act, updateInput, startOver, refs,
  } = useGameRound(options, react);
  const { questionHeading, resultHeading, inputElement, firstChoice, lastHint } = refs;
  const { round, result, expired } = state;
  const waiting = pending !== null;
  const canFeed = !!round && !result && !expired && !waiting;
  const booleanGame = round?.answerType === "boolean";
  const typedCookie = state.input.trim();
  const typedCookieLabel = typedCookie && round?.unit ? typedCookie + " " + round.unit : typedCookie;
  const reviewedChoices = round?.choices ?? [];
  const picking = booleanGame || (preferredMode === "pick" && reviewedChoices.length > 0);
  const latestFeedback = feedback?.roundId === round?.id ? feedback : null;
  const triedIds = tried?.roundId === round?.id ? tried?.ids : undefined;
  const nextLabel = gameSlug === "guess-the-book" ? "Next book" : booleanGame ? "Next puzzle" : "Next Question";

  function feed(guess?: RoundGuess) {
    if (!canFeed) return;
    setFeedback(null);
    rewards.prepareAudio();
    void act("check", guess);
  }

  const drag = useCookieDrag<RoundGuess>(feedTarget, ghost, feed);
  const reaction: MunchReaction = drag.active && canFeed ? "ready"
    : pending?.action === "check" && !latestFeedback ? "chew"
      : latestFeedback?.kind === "correct" || latestFeedback?.kind === "wrong" ? latestFeedback.kind
        : "idle";
  const choices: { label: string; guess: RoundGuess }[] = reviewedChoices.length
    ? reviewedChoices.map(choice => ({ label: choice.label, guess: { choiceId: choice.id } }))
    : booleanGame ? [{ label: "Yes", guess: true }, { label: "No", guess: false }] : [];
  const firstAvailableIndex = choices.findIndex(({ guess }) => typeof guess !== "object" || !triedIds?.includes(guess.choiceId));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    feed();
  }

  function next() {
    setFeedback(null);
    void act("next");
  }

  const sceneText = drag.over ? "Drop it!"
    : drag.active ? "Yum!"
      : latestFeedback?.kind === "correct"
        ? latestFeedback.stars > 1 ? "+" + latestFeedback.stars + " stars!" : latestFeedback.stars === 1 ? "Yum! +1 star" : "Yum!"
        : latestFeedback?.kind === "wrong" ? "Bleh!"
          : pending?.action === "check" ? "Nom nom…"
            : result || expired || !round ? "Munch the monster"
              : "Feed me!";

  return (
    <section className={styles.board} aria-labelledby="question-prompt" data-munch-board>
      <div className={styles.toolbar}>
        <span className={styles.label}>{round ? "Question " + state.questionNumber : "Play"}</span>
        <div className={styles.rewards}>
          <span className={styles.score} aria-live="polite" aria-atomic="true">
            {[0, 1, 2].map(index => <StarIcon key={index} filled={rewards.streak > 0 && index < ((rewards.streak - 1) % 3) + 1} />)}
            <span>{rewards.stars}<span className={styles.srOnly}> stars collected</span></span>
          </span>
          <span className={styles.streak} aria-live="polite" aria-atomic="true">
            <span aria-hidden="true">✦</span> {rewards.streak} streak
          </span>
          <button type="button" className={styles.sound} aria-label="Game sound" aria-pressed={rewards.sound} onClick={rewards.toggleSound}>
            <SoundIcon on={rewards.sound} /><span>Sound {rewards.sound ? "on" : "off"}</span>
          </button>
        </div>
      </div>

      <div className={styles.playGrid}>
        <div className={styles.question}>
          <h1 id="game-title" className={styles.gameTitle}>{gameName}</h1>
          <h2 key={round?.id} className={styles.prompt} id="question-prompt" ref={questionHeading} tabIndex={-1}>
            {round?.prompt ?? "No question is available right now."}
          </h2>
          {state.hints.length > 0 && (
            <ol className={styles.hints} aria-label="Hints" aria-live="polite">
              {state.hints.map((hint, index) => (
                <li key={index} tabIndex={-1} ref={index === state.hints.length - 1 ? lastHint : undefined}>
                  <strong>Clue {index + 1}</strong>{hint}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className={styles.scene} data-reaction={reaction}>
          <div className={styles.feedTarget} ref={feedTarget} data-feed-target aria-hidden="true">
            <span className={styles.sceneDot} />
            <span className={styles.sceneSparkle}>✦</span>
            <span className={styles.sceneStar}>✧</span>
            <svg viewBox="0 0 128 104" className={styles.feedGuide} aria-hidden="true" focusable="false">
              <path d="M12 94c-23-28 12-49 34-29 15 14-10 28-16 7-6-22 20-47 75-59" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="6 7" />
              <path d="m89 7 20 5-10 18" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <MunchMonster reaction={reaction} eventId={latestFeedback?.counter} />
          </div>
          <p className={styles.sceneMessage} data-event={latestFeedback?.kind}>{sceneText}</p>
        </div>

        <div className={styles.answers}>
          <div className={styles.notice} role="status">{notice}</div>
          {expired ? (
            <p className={styles.explanation}>This round has expired. Start over to keep playing.</p>
          ) : result ? (
            <RoundFeedback result={result} prompt={round?.prompt ?? ""} headingRef={resultHeading} />
          ) : round && (
            <>
              <div className={styles.attempt} role="status">
                {state.lastAccuracy !== null && (
                  <Accuracy key={retryNumber} value={state.lastAccuracy} retry feedback={state.lastAccuracyMessage} />
                )}
              </div>
              {!booleanGame && reviewedChoices.length > 0 && (
                <div className={styles.modes} role="group" aria-label="Answer mode">
                  <button type="button" aria-pressed={picking} disabled={waiting} onClick={() => setPreferredMode("pick")}>
                    Pick a cookie
                  </button>
                  <button type="button" aria-pressed={!picking} disabled={waiting} onClick={() => setPreferredMode("type")}>
                    Type an answer
                  </button>
                </div>
              )}
              {picking ? (
                <div className={styles.choices} data-count={choices.length} aria-label="Answer cookies" role="group">
                  {choices.map(({ label, guess }, index) => {
                    const failed = typeof guess === "object" && triedIds?.includes(guess.choiceId);
                    return (
                      <button
                        className={styles.cookie}
                        data-cookie={booleanGame ? label.toLowerCase() : "choice"}
                        data-failed={failed || undefined}
                        type="button"
                        key={label}
                        ref={index === firstAvailableIndex ? firstChoice : undefined}
                        disabled={waiting || Boolean(failed)}
                        onClick={() => feed(guess)}
                        {...drag.bind(guess, label)}
                      >
                        <CookieFrame /><span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form className={styles.form} onSubmit={submit} noValidate>
                  <label htmlFor="game-guess">{round.answerType === "number" ? "Your estimate" : "Your answer"}</label>
                  <div className={styles.inputRow}>
                    <div className={styles.inputWrap}>
                      <input
                        id="game-guess"
                        ref={inputElement}
                        value={state.input}
                        onChange={event => updateInput(event.target.value)}
                        type="text"
                        inputMode={round.answerType === "number" ? "decimal" : undefined}
                        aria-describedby={round.unit ? "guess-unit" : undefined}
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={200}
                        readOnly={waiting}
                        required
                        placeholder={round.answerType === "number" ? "Enter a number" : "Type your guess"}
                      />
                      {round.unit && <span id="guess-unit">{round.unit}</span>}
                    </div>
                    <button
                      className={styles.cookie}
                      data-cookie="typed"
                      type="submit"
                      disabled={waiting}
                      {...drag.bind(state.input, typedCookieLabel)}
                    >
                      <CookieFrame /><CookieIcon /><span>{pending?.action === "check" ? "Checking…" : "Submit guess"}</span>
                    </button>
                  </div>
                </form>
              )}

              <p className={styles.direction}>{picking ? "Drag or tap a cookie to feed Munch" : "Type an answer, then feed Munch your cookie"}</p>
              <div className={styles.actions}>
                {!state.hintsExhausted && (
                  <button className={styles.textButton} type="button" disabled={waiting} onClick={() => void act("hint")}>
                    {pending?.action === "hint" ? "Loading hint…" : "Show hint"}
                  </button>
                )}
                {round.answerType === "title" && (
                  <button className={styles.textButton} type="button" disabled={waiting} onClick={() => void act("reveal")}>
                    {pending?.action === "reveal" ? "Revealing…" : canRevealAndContinue(gameSlug) ? "Reveal answer" : "Show answer and end run"}
                  </button>
                )}
              </div>
            </>
          )}

          {canAdvance && (
            <button className={styles.primary} type="button" onClick={next} disabled={waiting}>
              {pending?.action === "next" ? "Loading question…" : nextLabel} <span aria-hidden="true">→</span>
            </button>
          )}
          {(!round || expired || (result && !canAdvance && (result.accuracy !== undefined || result.outcome === "revealed"))) && (
            <button className={styles.primary} type="button" onClick={startOver} disabled={waiting}>
              {round ? "Start over" : "Try again"}
            </button>
          )}
          <noscript><p className={styles.explanation}>Enable JavaScript to submit answers and continue playing.</p></noscript>
        </div>
      </div>
      <div ref={ghost} className={styles.dragGhost} hidden={!drag.label} aria-hidden="true">
        <CookieFrame /><span>{drag.label}</span>
      </div>
    </section>
  );
}
