"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";

import { canRevealAndContinue } from "@/lib/play/result";

import styles from "./GamePlayer.module.css";
import { MunchMonster, type MunchReaction } from "./MunchMonster";
import { Accuracy, RoundFeedback } from "./RoundFeedback";
import { SizeActivity } from "./SizeActivity";
import { BookScene, FrogScene, PlantScene, type GameMotion } from "./VariantScenes";
import { WordBalloons } from "./WordBalloons";
import { useCookieDrag } from "./useCookieDrag";
import { useGameRound, type GameRoundOptions, type RoundFeedbackEvent, type RoundGuess } from "./useGameRound";
import { useMunchRewards } from "./useMunchRewards";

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

type Feedback = { roundId: string; kind: RoundFeedbackEvent; counter: number; stars: number; guess?: RoundGuess };

const playModes: Record<string, string> = {
  "guess-the-movie": "Pick a cookie",
  "guess-the-book": "Pick a title",
  "guess-the-word": "Pop letters",
  "guess-the-plant": "Pick a seed",
  "guess-the-size": "Use the slider",
};

export function GamePlayer({ gameName, ...options }: GameRoundOptions & { gameName: string }) {
  const { gameSlug } = options;
  const rewards = useMunchRewards(gameSlug);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [preferredMode, setPreferredMode] = useState<"pick" | "type">("pick");
  const stage = useRef<HTMLDivElement>(null);
  const feedTarget = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const feedbackSequence = useRef(0);

  useEffect(() => {
    const element = stage.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.inView = String(entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function react(roundId: string, kind: RoundFeedbackEvent, guess?: RoundGuess) {
    const stars = kind === "letter" ? 0 : rewards.record(roundId, kind === "assisted" ? "skipped" : kind);
    setFeedback({ roundId, kind, counter: ++feedbackSequence.current, stars, guess });
  }

  const {
    state, pending, notice, canAdvance, dailyComplete, retryNumber, act, updateInput, startOver, refs,
  } = useGameRound(options, react);
  const { questionHeading, resultHeading, inputElement, firstChoice, lastHint } = refs;
  const { round, result, expired } = state;
  const waiting = pending !== null;
  const canFeed = !!round && !result && !expired && !waiting;
  const movie = gameSlug === "guess-the-movie";
  const booleanGame = round?.answerType === "boolean";
  const reviewedChoices = round?.choices ?? [];
  const hasAlternative = Boolean(round?.spelling || round?.slider || reviewedChoices.length);
  const picking = booleanGame || (preferredMode === "pick" && hasAlternative);
  const usingSpelling = picking && !!round?.spelling;
  const usingSlider = picking && !!round?.slider;
  const latestFeedback = feedback?.roundId === round?.id ? feedback : null;
  const activeGuess = pending?.guess ?? latestFeedback?.guess ?? result?.guess;
  const activeTile = typeof activeGuess === "object" && "tileId" in activeGuess ? activeGuess.tileId : undefined;
  const solved = result?.outcome === "correct" || result?.outcome === "assisted" || result?.outcome === "within";
  const motion: GameMotion = latestFeedback?.kind === "wrong" ? "wrong"
    : solved || latestFeedback?.kind === "correct" || latestFeedback?.kind === "assisted" ? "correct"
      : pending?.action === "check" ? "waiting" : "idle";
  const sceneProps = { motion, eventId: latestFeedback?.counter, art: motion === "correct" ? result?.art : undefined };
  const nextLabel = gameSlug === "guess-the-book" ? "Next book" : booleanGame ? "Next puzzle" : "Next Question";

  function feed(guess?: RoundGuess) {
    if (!canFeed) return;
    setFeedback(null);
    rewards.prepareAudio();
    void act("check", guess);
  }

  const drag = useCookieDrag<RoundGuess>(feedTarget, ghost, feed);
  const reaction: MunchReaction = drag.over && canFeed ? "ready"
    : motion === "waiting" ? "idle" : motion;
  const choices: { label: string; guess: RoundGuess }[] = reviewedChoices.length
    ? reviewedChoices.map(choice => ({ label: choice.label, guess: { choiceId: choice.id } }))
    : booleanGame ? [{ label: "Yes", guess: true }, { label: "No", guess: false }] : [];
  const failedChoice = (guess: RoundGuess) => typeof guess === "object" && "choiceId" in guess
    && state.rejectedChoiceIds.includes(guess.choiceId);
  const firstAvailableIndex = choices.findIndex(({ guess }) => !failedChoice(guess));
  const activeChoice = typeof activeGuess === "object" && "choiceId" in activeGuess
    ? reviewedChoices.find(choice => choice.id === activeGuess.choiceId)?.label.toLowerCase() : undefined;
  const frogSide = activeGuess === true || activeChoice === "yes" ? "yes"
    : activeGuess === false || activeChoice === "no" ? "no" : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    feed();
  }

  function next() {
    setFeedback(null);
    void act("next");
  }

  function answerChoices() {
    return (
      <div className={booleanGame ? styles.lilyChoices : styles.choices} data-count={choices.length} aria-label={movie ? "Answer cookies" : "Answer choices"} role="group">
        {choices.map(({ label, guess }, index) => {
          const failed = failedChoice(guess);
          return (
            <button
              className={movie ? styles.cookie : styles.tile}
              data-option={booleanGame ? label.toLowerCase() : undefined}
              data-failed={failed || undefined}
              type="button"
              key={label}
              ref={index === firstAvailableIndex ? firstChoice : undefined}
              disabled={waiting || failed}
              onClick={() => feed(guess)}
              {...(movie ? drag.bind(guess, label) : {})}
            >
              {movie && <CookieFrame />}<span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const sceneText = drag.over ? "Drop it!"
    : drag.active ? "Yum!"
      : latestFeedback?.kind === "correct"
        ? latestFeedback.stars > 1 ? "+" + latestFeedback.stars + " stars!" : latestFeedback.stars === 1 ? "Yum! +1 star" : "Yum!"
        : latestFeedback?.kind === "wrong" ? "Bleh!"
          : pending?.action === "check" ? "Checking…"
            : result || expired || !round ? "Munch the monster"
              : "Feed me!";

  return (
    <section className={styles.board} aria-labelledby="question-prompt" data-munch-board data-play-game={gameSlug}>
      <div className={styles.toolbar}>
        <span className={styles.label}>{round
          ? `Question ${state.questionNumber}${options.roundLimit === undefined ? "" : ` of ${options.roundLimit}`}`
          : "Play"}</span>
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
          {round && !result && !expired && !booleanGame && hasAlternative && (
            <div className={styles.modes} role="group" aria-label="Answer mode">
              <button type="button" aria-pressed={picking} disabled={waiting} onClick={() => setPreferredMode("pick")}>
                {gameSlug === "guess-the-word" && !round.spelling ? "Pick a word"
                  : gameSlug === "guess-the-size" && !round.slider ? "Pick an estimate"
                    : playModes[gameSlug] ?? "Pick an answer"}
              </button>
              <button type="button" aria-pressed={!picking} disabled={waiting} onClick={() => setPreferredMode("type")}>
                Type an answer
              </button>
            </div>
          )}
        </div>

        <div className={styles.scene} ref={stage} data-restored={Boolean(result && !latestFeedback)}>
          {movie && <div className={styles.movieScene} data-reaction={reaction}>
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
          </div>}
          {gameSlug === "guess-the-book" && <BookScene {...sceneProps} />}
          {gameSlug === "guess-the-plant" && <PlantScene {...sceneProps} />}
          {gameSlug === "yes-or-no" && (
            <div className={styles.frogScene}>
              <FrogScene {...sceneProps} side={frogSide} />
              {round && !result && !expired && answerChoices()}
            </div>
          )}
          {gameSlug === "guess-the-word" && (
            <WordBalloons
              spelling={usingSpelling ? round?.spelling : undefined}
              reaction={motion}
              eventId={sceneProps.eventId}
              picked={activeTile}
              disabled={!canFeed}
              onPick={tileId => {
                if (round?.spelling) feed({ tileId, position: round.spelling.accepted.length });
              }}
              solvedWord={result && (result.outcome === "correct" || result.outcome === "assisted") &&
                typeof result.answer === "string" ? result.answer : undefined}
            />
          )}
          {gameSlug === "guess-the-size" && (
            <SizeActivity
              slider={usingSlider ? round?.slider : undefined}
              unit={round?.unit ?? ""}
              input={state.input}
              onInput={updateInput}
              onSubmit={feed}
              disabled={!canFeed}
              reaction={motion}
              eventId={sceneProps.eventId}
            />
          )}
        </div>

        <div className={styles.answers}>
          {pending?.action === "check" && <p className={styles.srOnly} role="status">Checking your answer.</p>}
          <div className={styles.notice} role="status">{notice}</div>
          {expired ? (
            <p className={styles.explanation}>This round has expired. Start over to keep playing.</p>
          ) : result ? (
            <RoundFeedback result={result} prompt={round?.prompt ?? ""} headingRef={resultHeading} />
          ) : round && (
            <>
              <div className={styles.attempt} role="status">
                {state.lastAccuracy !== null && (
                  <Accuracy key={retryNumber} value={state.lastAccuracy} passed={false} retry feedback={state.lastAccuracyMessage} />
                )}
              </div>
              {booleanGame || usingSpelling || usingSlider ? null : picking ? answerChoices() : (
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
                      className={movie ? styles.cookie : styles.tile}
                      data-cookie="typed"
                      type="submit"
                      disabled={waiting}
                      {...(movie ? drag.bind(state.input, state.input.trim()) : {})}
                    >
                      {movie && <><CookieFrame /><CookieIcon /></>}
                      <span>{pending?.action === "check" ? "Checking…" : "Submit guess"}</span>
                    </button>
                  </div>
                </form>
              )}

              {movie && <p className={styles.direction}>{picking ? "Drag or tap a cookie to feed Munch" : "Type an answer, then feed Munch your cookie"}</p>}
              {picking && gameSlug === "guess-the-book" && <p className={styles.direction}>Pick a title to turn the page.</p>}
              {picking && gameSlug === "guess-the-plant" && <p className={styles.direction}>Pick a seed and watch it grow.</p>}
              {booleanGame && <p className={styles.direction}>Choose a lily pad for the frog.</p>}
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
          {dailyComplete && (
            <div className={styles.dailyComplete}>
              <p>Daily set complete.</p>
              <Link className={styles.primary} href={`/${gameSlug}`} prefetch={false}>Keep practicing <span aria-hidden="true">→</span></Link>
            </div>
          )}
          {(!round || expired || (result && !canAdvance && !dailyComplete && (result.accuracy !== undefined || result.outcome === "revealed"))) && (
            <button className={styles.primary} type="button" onClick={startOver} disabled={waiting}>
              {round ? "Start over" : "Try again"}
            </button>
          )}
          {round && !expired && options.roundLimit === undefined && (!result || canAdvance) && (
            <button className={styles.textButton} type="button" disabled={waiting} onClick={() => { setFeedback(null); startOver(); }}>
              Restart run
            </button>
          )}
          <noscript><p className={styles.explanation}>Enable JavaScript to submit answers and continue playing.</p></noscript>
        </div>
      </div>
      {movie && <div ref={ghost} className={styles.dragGhost} hidden={!drag.label} aria-hidden="true">
        <CookieFrame /><span>{drag.label}</span>
      </div>}
    </section>
  );
}
