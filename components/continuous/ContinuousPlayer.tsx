"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { emptyExtras, inspect, type Rule } from "@/lib/continuous/engine";
import { passwordRules, passwordVariants } from "@/lib/continuous/password";
import { wordRules, words } from "@/lib/continuous/word";
import { Treasure } from "./Treasure";
import { Balloons } from "./Balloons";
import styles from "./Continuous.module.css";

type Game = "word" | "password";

export function ContinuousPlayer({ game, seed }: { game: Game; seed: number }) {
  const [run, setRun] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);
  const count = game === "word" ? words.length : passwordVariants;
  const index = (seed + run) % count;

  function again() {
    // Mount the new editor during the button gesture so mobile browsers can open the keyboard.
    flushSync(() => setRun((n) => n + 1));
    field.current?.focus();
  }

  return <Run game={game} index={index} key={`${game}:${seed}:${run}`} field={field} again={again} />;
}

function Run({ game, index, field, again }: {
  game: Game;
  index: number;
  field: RefObject<HTMLTextAreaElement | null>;
  again: () => void;
}) {
  const word = game === "word";
  const [rules] = useState(() => (word ? wordRules(index) : passwordRules(index)));
  const [input, setInput] = useState("");
  const [visible, setVisible] = useState(1);
  const [extras, setExtras] = useState(emptyExtras);
  const [hint, setHint] = useState<number | null>(null);
  const [restart, setRestart] = useState(false);
  const [notice, setNotice] = useState("");
  const restartButton = useRef<HTMLButtonElement>(null);
  const { failed, passed, next, complete } = inspect(rules, input, visible, extras);
  const regress = failed.some((i) => i < visible - 1);
  const [target, meaning, otherMeaning] = words[index % words.length];
  const solution = word
    ? `${meaning} ${otherMeaning}`
    : "All 35 rules hold at once. You kept Rolo’s star and found the gem.";
  const solutionTitle = word ? target.toUpperCase() : "Treasure unlocked!";
  const currentHint = hint !== null && failed.includes(hint) ? hint : null;
  const firstFailed = failed[0];
  const progress = complete
    ? "All rules met"
    : !failed.length
      ? "New rule incoming…"
      : regress
        ? "A past rule broke!"
        : "Active rules";
  const announcement = complete
    ? `${solutionTitle} ${solution}`
    : currentHint !== null
      ? `Hint for rule ${currentHint + 1}. ${rules[currentHint].hint}`
      : firstFailed !== undefined
        ? `${passed} of ${visible} met. ${regress ? "Fix rule" : "Rule"} ${firstFailed + 1}. ${rules[firstFailed].text}`
        : progress;

  useEffect(() => {
    if (next === visible) return;
    const id = window.setTimeout(() => setVisible(next), 320);
    return () => window.clearTimeout(id);
  }, [next, visible]);

  function change(raw: string) {
    const value = word ? raw.replace(/[^a-zA-Z]/g, "").toLowerCase() : raw.replace(/[^!-~★]/g, "");
    setNotice(
      value.length !== raw.length
        ? word
          ? "Use English letters only."
          : "Use English letters, digits, punctuation or ★. No spaces."
        : "",
    );
    setInput(value);
    if (hint !== null && rules[hint].test(value, extras)) setHint(null);
    setRestart(false);
  }

  function insert(token: string) {
    const el = field.current;
    if (!el) return;
    const start = el.selectionStart;
    const edited = input.slice(0, start) + token + input.slice(el.selectionEnd);
    if (edited.length > el.maxLength) {
      setNotice("Make room by removing a character first.");
      return;
    }
    change(edited);
    el.focus({ preventScroll: true });
    requestAnimationFrame(() => el.setSelectionRange(start + token.length, start + token.length));
  }

  function confirmRestart(show: boolean) {
    flushSync(() => setRestart(show));
    restartButton.current?.focus({ preventScroll: true });
  }

  function special(r: Rule) {
    if (r.action === "star" && !input.includes("★")) return <button onClick={() => insert("★")}>Insert ★</button>;
    if (r.action === "snack" && !input.includes(":3"))
      return <button onClick={() => insert(":3")}>Give :3</button>;
    if (r.action === "sparks")
      return [1, 2, 4].map((bit, i) => (
        <button
          key={bit}
          className={styles.spark}
          aria-label={`Put out spark ${i + 1}`}
          disabled={!!(extras.sparks & bit)}
          onClick={() => setExtras((e) => ({ ...e, sparks: e.sparks | bit }))}
        >
          {extras.sparks & bit ? (
            "✓"
          ) : (
            <svg
              viewBox="0 0 28 32"
              width="23"
              height="26"
              aria-hidden="true"
              fill="#ff7846"
              stroke="#342047"
              strokeWidth="2.3"
              strokeLinejoin="round"
            >
              <path d="M4 14Q6 19 8 17 7 10 16 2 14 10 21 13 25 17 24 23 22 31 13 30 0 29 4 14Z" />
              <path d="M10 27q-2-4 4-10 1 5 4 7 0 6-5 6Z" fill="#ffdf5a" strokeWidth="1.4" />
            </svg>
          )}
        </button>
      ));
    if (r.action === "ban")
      return ["q", "h", "z"].map((c) => (
        <button key={c} aria-pressed={extras.banned === c} onClick={() => setExtras((e) => ({ ...e, banned: c }))}>
          Ban {c.toUpperCase()}
        </button>
      ));
  }

  const met = rules
    .slice(0, visible)
    .map((_, i) => i)
    .filter((i) => !failed.includes(i))
    .reverse();
  return (
    <section className={styles.board} data-mode={game} aria-labelledby={game + "-title"}>
      <div className={styles.scene}>
        <div className={styles.heading}>
          <h1 id={game + "-title"}>{word ? "Guess the Word" : "Guess the Password"}</h1>
          <span className={styles.badge}>{complete ? "Solved!" : `Rule ${visible}`}</span>
        </div>
        <div className={styles.art}>
          {word ? (
            <Balloons text={input} length={target.length} won={complete} />
          ) : (
            <Treasure mood={complete ? "open" : regress ? "oops" : failed.length ? "waiting" : "curious"} />
          )}
        </div>
        <p className={styles.mission}>
          {complete
            ? word
              ? "You found both meanings!"
              : "Rolo’s treasure is yours!"
            : word
              ? meaning
              : "Keep every rule true to open Rolo’s chest."}
        </p>
      </div>
      <div className={styles.panel}>
        <div className={styles.row}>
          <label htmlFor={game === "word" ? "letters-draft" : "rolo-draft"}>
            {word ? "Your word" : "Your game password"}
          </label>
          <span>
            {input.length}{" "}
            {word ? (input.length === 1 ? "letter" : "letters") : input.length === 1 ? "character" : "characters"}
          </span>
        </div>
        <textarea
          ref={field}
          id={game === "word" ? "letters-draft" : "rolo-draft"}
          className={styles.editor}
          value={input}
          readOnly={complete}
          onChange={(e) => change(e.target.value)}
          rows={word ? 1 : Math.max(1, Math.ceil(input.length / 23))}
          maxLength={word ? 14 : 99}
          placeholder={word ? "Try an English word" : "Invent a password for Rolo"}
          aria-describedby={game + "-note"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          data-1p-ignore="true"
          data-lpignore="true"
          data-private="true"
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
        />
        <p className={styles.note} id={game + "-note"}>
          {word ? "Edit the same word as new clues appear." : "Use a made-up code. Never enter a real password."}
        </p>
        {notice && <p className={styles.notice}>{notice}</p>}
        <p role="status" className={styles.announcement}>{complete ? announcement : notice || announcement}</p>
        <div className={styles.progress} aria-hidden="true">
          <span style={{ width: (100 * passed) / rules.length + "%" }} />
        </div>
        <div className={styles.row}>
          <strong>{progress}</strong>
          <span>
            {passed} of {visible} met
          </span>
        </div>
        {complete && (
          <div className={styles.win}>
            <h2>{solutionTitle}</h2>
            <p>{solution}</p>
            <button className={styles.primary} onClick={again}>
              {word ? "Next word" : "Play again"} →
            </button>
          </div>
        )}
        <div className={styles.stack}>
          {failed.map((i) => {
            const r = rules[i];
            return (
              <article className={styles.rule} key={i} data-broken={i < visible - 1}>
                <div className={styles.ruleHead}>
                  <strong>
                    {i < visible - 1 ? "Fix rule" : "Rule"} {i + 1}
                  </strong>
                  <button
                    className={styles.hint}
                    aria-controls={currentHint === i ? `${game}-rule-hint-${i}` : undefined}
                    aria-expanded={currentHint === i}
                    onClick={() => setHint(currentHint === i ? null : i)}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    >
                      <path d="M9 21h6M9 17h6c0-4 4-4 4-9a7 7 0 0 0-14 0c0 5 4 5 4 9Z" />
                    </svg>
                    {currentHint === i ? "Hide hint" : "Hint"}
                  </button>
                </div>
                <p>
                  {r.color && <i className={styles.swatch} style={{ background: r.color }} />} {r.text}
                </p>
                {r.detail && <p className={styles.detail}>{r.detail(input)}</p>}
                {r.action && <div className={styles.tools}>{special(r)}</div>}
                {currentHint === i && <p className={styles.tip} id={`${game}-rule-hint-${i}`}>{r.hint}</p>}
              </article>
            );
          })}
        </div>
        {met.length > 0 && (
          <details className={styles.history}>
            <summary>✓ Passed rules ({met.length})</summary>
            <ol>
              {met.map((i) => (
                <li key={i}>
                  <b>{i + 1}.</b> {rules[i].text}{" "}
                  {rules[i].action === "ban" && <b>({extras.banned.toUpperCase()})</b>}
                </li>
              ))}
            </ol>
          </details>
        )}
        {!complete && (
          <div className={styles.restart}>
            {restart ? (
              <>
                <span>Discard this attempt?</span>
                <button ref={restartButton} onClick={() => confirmRestart(false)}>Keep playing</button>
                <button onClick={again}>Start over</button>
              </>
            ) : (
              <button ref={restartButton} onClick={() => confirmRestart(true)}>
                ↻ {word ? "Try a different word" : "Restart with new clues"}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
