"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { songById } from "@/lib/song/catalog";
import { CLIP_SECONDS, MAXIMUM_SCORE, SONG_ROUNDS, WRONG_PENALTY, newRun, parseRun,
  practiceSongIds, resolveRound, scoreFor, searchSongs, type SongResult } from "@/lib/song/game";
import { playMelody } from "@/lib/song/audio";
import { SongArt } from "./SongArt";
import styles from "./SongPlayer.module.css";

const waves = [11, 25, 38, 17, 48, 30, 54, 35, 21, 44, 60, 33, 17, 44, 29, 55, 37, 24, 48, 16, 38, 27, 13, 44, 53, 26, 36, 58, 19, 37, 47, 25, 40, 15, 29, 42, 23, 13, 32, 21];

function displaySeconds(seconds: number) {
  return seconds + "s";
}

function PlaySymbol({ playing }: { playing: boolean }) {
  return <span aria-hidden="true" className={playing ? styles.stopSymbol : styles.playSymbol} />;
}

export function SongPlayer({ date, mode, initialIds }: { date: string; mode: "daily" | "practice"; initialIds: string[] }) {
  const key = mode === "daily" ? "guess-the-song:v1:daily:" + date : "guess-the-song:v1:practice";
  const [run, setRun] = useState(() => newRun(initialIds));
  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState<SongResult | null>(null);
  const [query, setQuery] = useState("");
  const [activeOption, setActiveOption] = useState(-1);
  const [feedback, setFeedback] = useState("");
  const [playing, setPlaying] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const contextRef = useRef<AudioContext | null>(null);
  const stopRef = useRef<null | (() => void)>(null);
  const timerRef = useRef<number | null>(null);
  const playbackGeneration = useRef(0);
  const playable = songById.get(run.ids[run.results.length]);
  const resultSong = revealed && songById.get(revealed.id);
  const finished = !revealed && run.results.length === SONG_ROUNDS;
  const round = Math.min(SONG_ROUNDS, revealed ? run.results.length : run.results.length + 1);
  const score = run.results.reduce((sum, result) => sum + result.points, 0);
  const potential = scoreFor(run.level, run.wrong.length);
  const duration = CLIP_SECONDS[run.level];
  const suggestions = query ? searchSongs(query).filter(song => !run.wrong.includes(song.id)) : [];
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const initialIdsRef = useRef(initialIds);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const previous = parseRun(sessionStorage.getItem(key) ?? "", mode === "daily" ? initialIdsRef.current : undefined);
        if (previous) setRun(previous);
      } catch { /* Storage is optional. */ }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [key, mode]);

  useEffect(() => {
    if (!ready) return;
    try { sessionStorage.setItem(key, JSON.stringify(run)); } catch { /* Private mode may disable storage. */ }
  }, [run, ready, key]);

  useEffect(() => () => {
    playbackGeneration.current++;
    if (timerRef.current) clearTimeout(timerRef.current);
    stopRef.current?.();
    void contextRef.current?.close().catch(() => {});
    contextRef.current = null;
  }, []);

  useEffect(() => {
    if (revealed || finished) resultRef.current?.focus();
  }, [revealed, finished]);

  function stop() {
    playbackGeneration.current++;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
  }

  async function listen(level = run.level, song = playable, completed = false) {
    if (!song) return;
    stop();
    const generation = playbackGeneration.current;
    try {
      const LegacyAudio = (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      const Audio = window.AudioContext || LegacyAudio;
      if (!Audio) throw new Error("Your browser does not support audio playback.");
      const context = contextRef.current ?? new Audio();
      contextRef.current = context;
      if (context.state !== "running") await context.resume();
      if (generation !== playbackGeneration.current) return;
      const seconds = CLIP_SECONDS[level];
      stopRef.current = playMelody(context, song, seconds);
      setPlaying(true);
      setFeedback("");
      if (!completed) setRun(previous => ({ ...previous, level: Math.max(previous.level, level), heard: true }));
      timerRef.current = window.setTimeout(() => {
        if (generation !== playbackGeneration.current) return;
        stopRef.current?.();
        stopRef.current = null;
        timerRef.current = null;
        setPlaying(false);
      }, seconds * 1000 + 50);
    } catch {
      if (generation === playbackGeneration.current) {
        setPlaying(false);
        setFeedback("Audio could not play. Check your sound settings and try again.");
      }
    }
  }

  function unlock(level: number) {
    if (!ready || !playable || level <= run.level || revealed || finished) return;
    setRun(previous => ({ ...previous, level }));
    void listen(level);
  }

  function submit(id: string) {
    if (!ready || !playable || !run.heard || revealed || finished || run.wrong.includes(id)) return;
    if (id === playable.id) {
      complete(true);
    } else {
      stop();
      setRun(previous => ({ ...previous, wrong: [...previous.wrong, id] }));
      setQuery("");
      setActiveOption(-1);
      setFeedback("Not quite! −" + WRONG_PENALTY + " points. Try another song or unlock more audio.");
      inputRef.current?.focus();
    }
  }

  function complete(correct: boolean) {
    if (!ready || !playable || revealed || finished) return;
    stop();
    const next = resolveRound(run, correct);
    setRun(next);
    setRevealed(next.results.at(-1) ?? null);
    setQuery("");
    setFeedback("");
    setActiveOption(-1);
  }

  function nextRound() {
    stop();
    setRevealed(null);
    setQuery("");
    setActiveOption(-1);
    setFeedback("");
  }

  function nextPractice() {
    stop();
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    setRun(newRun(practiceSongIds(seed, run.ids)));
    setRevealed(null);
    setQuery("");
    setActiveOption(-1);
    setFeedback("");
    setShareStatus("");
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const choice = suggestions[activeOption >= 0 ? activeOption : 0];
    if (choice && (activeOption >= 0 || suggestions.length === 1)) submit(choice.id);
  }

  async function share() {
    const text = ["Guess the Song" + (mode === "daily" ? " · " + date : " · Practice"),
      score.toLocaleString() + "/" + MAXIMUM_SCORE.toLocaleString(),
      run.results.map(result => result.correct ? "🟩" : "⬛").join(""),
      "https://guessthegame.net/guess-the-song"].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setShareStatus("Result copied!");
    } catch {
      setShareStatus("Copy not available in this browser.");
    }
  }

  return (
    <section className={styles.shell} aria-labelledby="song-title">
      <div className={styles.titleRow}>
        <div>
          <h1 id="song-title">Guess the Song</h1>
          <p>How much music do you need?</p>
        </div>
        <SongArt playing={playing} />
      </div>
      <nav className={styles.tabs} aria-label="Game mode">
        <Link href="/guess-the-song" prefetch={false} aria-current={mode === "daily" ? "page" : undefined}>Daily</Link>
        <Link href="/guess-the-song?mode=practice" prefetch={false} aria-current={mode === "practice" ? "page" : undefined}>Unlimited</Link>
      </nav>
      <div className={styles.scoreboard}>
        <div><span>Track {round} / {SONG_ROUNDS}</span><div className={styles.dots} aria-label={run.results.length + " tracks completed"}>
          {run.ids.map((id, index) => <i key={id} className={index < run.results.length ? run.results[index].correct ? styles.correct : styles.missed : index === run.results.length ? styles.current : undefined} />)}
        </div></div>
        <div className={styles.total}><span>Total score</span><strong>{score.toLocaleString()}</strong></div>
      </div>
      {finished ? (
        <div className={styles.result} ref={resultRef} tabIndex={-1}>
          <span className={styles.resultIcon} aria-hidden="true">★</span>
          <h2>{mode === "daily" ? "Daily mix complete!" : "Mix complete!"}</h2>
          <strong className={styles.finalScore}>{score.toLocaleString()} <small>/ {MAXIMUM_SCORE.toLocaleString()}</small></strong>
          <p>{run.results.filter(r => r.correct).length} of {SONG_ROUNDS} tracks identified.</p>
          <ol className={styles.trackList}>{run.results.map(result => (
            <li key={result.id}><span aria-hidden="true" className={result.correct ? styles.passText : styles.failText}>{result.correct ? "✓" : "×"}</span><span>{songById.get(result.id)?.title}</span><strong>{result.points}</strong></li>
          ))}</ol>
          <div className={styles.actions}>
            <button type="button" onClick={share} className={styles.secondary}>Copy result</button>
            {mode === "practice" ? <button className={styles.primary} onClick={nextPractice}>New mix</button> :
              <Link className={styles.primary} href="/guess-the-song?mode=practice">Keep playing</Link>}
          </div>
          <p className={styles.feedback} role="status">{shareStatus}</p>
          {mode === "daily" && <p className={styles.small}>A new daily mix arrives at midnight Beijing time (UTC+8).</p>}
        </div>
      ) : revealed && resultSong ? (
        <div className={styles.result} ref={resultRef} tabIndex={-1}>
          <span className={styles.resultIcon} aria-hidden="true">{revealed.correct ? "✓" : "♫"}</span>
          <p className={styles.status}>{revealed.correct ? "You got it!" : "The song was…"}</p>
          <h2>{resultSong.title}</h2>
          <p>{resultSong.credit}</p>
          <strong className={styles.finalScore}>+{revealed.points} <small>pts</small></strong>
          <div className={styles.actions}>
            <button className={styles.secondary} onClick={() => playing ? stop() : void listen(CLIP_SECONDS.length - 1, resultSong, true)}><PlaySymbol playing={playing} />{playing ? "Stop" : "Hear the melody"}</button>
            <button className={styles.primary} onClick={nextRound}>{run.results.length === SONG_ROUNDS ? "See results" : "Next track →"}</button>
          </div>
          <p className={styles.feedback} role="status">{feedback}</p>
        </div>
      ) : (
        <div className={styles.game}>
          <div className={styles.player}>
            <div className={styles.playerTop}>
              <div><span className={styles.playerLabel}>Audio clue</span><strong>{displaySeconds(duration)} <small>unlocked</small></strong></div>
              <div className={styles.potential}><span>Worth</span><strong>{potential.toLocaleString()} pts</strong></div>
            </div>
            <div className={styles.waveform} data-playing={playing} aria-hidden="true">
              {waves.map((height, index) => (
                <i key={index} data-open={index < Math.max(2, Math.round((run.level + 1) * waves.length / CLIP_SECONDS.length))} style={{ "--height": height + "px", "--delay": index * 25 + "ms" } as CSSProperties} />
              ))}
            </div>
            <button type="button" className={styles.listen} disabled={!ready} onClick={() => playing ? stop() : void listen()}>
              <PlaySymbol playing={playing} /> {playing ? "Stop" : "Play " + displaySeconds(duration)}
            </button>
            <div className={styles.unlocks} role="group" aria-label="Unlock a longer audio clue">
              {CLIP_SECONDS.map((seconds, index) => <button type="button" key={seconds} aria-pressed={index === run.level} disabled={!ready || index < run.level}
                className={index === run.level ? styles.selected : undefined}
                onClick={() => index === run.level ? void listen() : unlock(index)}>{displaySeconds(seconds)}</button>)}
            </div>
            <button type="button" className={styles.more} disabled={!ready || run.level === CLIP_SECONDS.length - 1}
              onClick={() => unlock(run.level + 1)}>{run.level === CLIP_SECONDS.length - 1 ? "Full clip unlocked" : "Hear more →"}</button>
          </div>

          <form className={styles.guessArea} onSubmit={submitForm}>
            <label htmlFor="song-answer">What song is it?</label>
            <div className={styles.searchGroup}>
              <input id="song-answer" ref={inputRef} value={query} disabled={!ready || !run.heard} placeholder={run.heard ? "Type a title or composer…" : "Play the clip first"}
                autoComplete="off" autoCorrect="off" spellCheck={false} role="combobox" aria-autocomplete="list" aria-expanded={suggestions.length > 0}
                aria-controls="song-options" aria-activedescendant={activeOption >= 0 && suggestions[activeOption] ? "song-option-" + suggestions[activeOption].id : undefined}
                onChange={e => { setQuery(e.target.value); setActiveOption(-1); setFeedback(""); }}
                onKeyDown={e => {
                  if (e.key === "ArrowDown" && suggestions.length) { e.preventDefault(); setActiveOption(i => (i + 1) % suggestions.length); }
                  else if (e.key === "ArrowUp" && suggestions.length) { e.preventDefault(); setActiveOption(i => i <= 0 ? suggestions.length - 1 : i - 1); }
                  else if (e.key === "Escape") { setQuery(""); setActiveOption(-1); }
                }} />
              <button className={styles.primary} type="submit" disabled={!run.heard || (activeOption < 0 && suggestions.length !== 1)}>Guess</button>
            </div>
            {suggestions.length > 0 && (
              <ul className={styles.suggestions} id="song-options" role="listbox" aria-label="Matching songs">
                {suggestions.map((song, index) => <li role="option" aria-selected={activeOption === index} id={"song-option-" + song.id} key={song.id}>
                  <button type="button" tabIndex={-1} className={index === activeOption ? styles.highlight : undefined} onClick={() => submit(song.id)}>
                    <strong>{song.title}</strong><small>{song.credit}</small>
                  </button></li>)}
              </ul>
            )}
            {run.heard && query.trim() && suggestions.length === 0 && <p className={styles.empty}>No matching title. Try another word.</p>}
          </form>
          <p className={styles.feedback} role="status">{feedback || (run.wrong.length ? "Wrong guesses: " + run.wrong.length : "")}</p>
          <div className={styles.bottom}>
            <p>Shorter clues earn more points.</p>
            <button type="button" disabled={!ready} onClick={() => complete(false)}>Skip track →</button>
          </div>
        </div>
      )}
    </section>
  );
}
