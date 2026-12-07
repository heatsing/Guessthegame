"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import type { PublicSpelling } from "@/lib/play/types";

import styles from "./WordBalloons.module.css";

type WordBalloonsProps = {
  spelling?: PublicSpelling;
  solvedWord?: string;
  disabled: boolean;
  reaction: "idle" | "waiting" | "wrong" | "correct";
  eventId?: number;
  picked?: string;
  onPick: (id: string) => void;
};

const colors = ["#ff8eae", "#ffcc51", "#a895ff", "#6bddb2", "#ffa06d", "#79c8f5"];
const emptyAccepted: string[] = [];

function Balloon({ label, color }: { label?: string; color: string }) {
  return (
    <svg className={styles.art} viewBox="0 0 68 112" aria-hidden="true" focusable="false">
      <path d="M34 77c8 11-12 18-6 27 2 3 7 3 11 2" fill="none" stroke="#634f75" strokeWidth="1.9" strokeLinecap="round" />
      <path d="m34 67-6 10h12Z" fill={color} stroke="#352346" strokeWidth="2.6" strokeLinejoin="round" />
      <path
        d="M34 71C18 71 5 52 5 34 5 17 17 4 34 4s29 13 29 30c0 18-13 37-29 37Z"
        fill={color}
        stroke="#352346"
        strokeWidth="3.2"
      />
      <path d="M15 27c1-6 5-11 12-13" fill="none" stroke="#fffdf8" strokeWidth="4.4" strokeLinecap="round" />
      {label && <text x="34" y="48" textAnchor="middle" className={styles.letter}>{label}</text>}
    </svg>
  );
}

export function WordBalloons({
  spelling, solvedWord, disabled, reaction, eventId, picked, onPick,
}: WordBalloonsProps) {
  const board = useRef<HTMLDivElement>(null);
  const flying = useRef<HTMLSpanElement>(null);
  const balloons = useRef(new Map<string, HTMLButtonElement>());
  const slots = useRef(new Map<number, HTMLLIElement>());
  const accepted = spelling?.accepted ?? emptyAccepted;
  const priorAccepted = useRef(accepted);
  const complete = Boolean(solvedWord || (spelling && accepted.length === spelling.length));
  const tiles = spelling?.tiles;
  const solution = solvedWord?.toUpperCase();
  const solvedLetters = solution && /^[A-Z]+$/.test(solution) ? [...solution] : undefined;
  const letters = solvedLetters ?? Array.from({ length: spelling?.length ?? 0 }, (_, index) =>
    tiles?.find(({ id }) => id === accepted[index])?.label ?? "",
  );

  useEffect(() => {
    if (!tiles || disabled || complete) return;

    function chooseLetter(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || !/^[a-z]$/i.test(event.key)) return;
      const scene = board.current;
      const target = event.target instanceof Element ? event.target : null;
      if (!scene || !target || scene.closest('[data-in-view="false"]')) return;
      const editing = target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox']");
      const externalControl = !scene.contains(target) &&
        target.closest("a[href], button, summary, [tabindex]:not([tabindex='-1']), [role='button'], [role='link'], [role='menu'], [role='dialog']");
      if (editing || externalControl) return;

      const key = event.key.toUpperCase();
      const tile = tiles?.find(({ id, label }) => label.toUpperCase() === key && !accepted.includes(id));
      if (!tile) return;
      event.preventDefault();
      onPick(tile.id);
    }

    window.addEventListener("keydown", chooseLetter);
    return () => window.removeEventListener("keydown", chooseLetter);
  }, [accepted, complete, disabled, onPick, tiles]);

  useLayoutEffect(() => {
    const old = priorAccepted.current;
    priorAccepted.current = accepted;
    const id = accepted.at(-1);
    if (!id || picked !== id || accepted.length !== old.length + 1 ||
      !old.every((tile, index) => tile === accepted[index]) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const container = board.current?.getBoundingClientRect();
    const source = balloons.current.get(id)?.getBoundingClientRect();
    const slot = slots.current.get(accepted.length - 1);
    const flight = flying.current;
    const label = tiles?.find((tile) => tile.id === id)?.label;
    if (!container || !source || !slot || !flight || !label) return;

    const destination = slot.getBoundingClientRect();
    flight.textContent = label;
    flight.style.setProperty("--flight-x", `${source.left + source.width / 2 - container.left}px`);
    flight.style.setProperty("--flight-y", `${source.top + source.height * 0.38 - container.top}px`);
    flight.style.setProperty("--slot-x", `${destination.left + destination.width / 2 - container.left}px`);
    flight.style.setProperty("--slot-y", `${destination.top + destination.height / 2 - container.top}px`);
    slot.dataset.arriving = "true";
    flight.dataset.flying = "true";

    function land() {
      if (slot) delete slot.dataset.arriving;
      if (flight) delete flight.dataset.flying;
    }

    flight.addEventListener("animationend", land);
    flight.addEventListener("animationcancel", land);
    return () => {
      flight.removeEventListener("animationend", land);
      flight.removeEventListener("animationcancel", land);
      land();
    };
  }, [accepted, picked, tiles]);

  return (
    <div
      className={styles.board}
      ref={board}
      data-activity="word"
      role={spelling || solution ? "group" : undefined}
      aria-label={spelling || solution ? "Balloon spelling" : undefined}
      aria-busy={reaction === "waiting" || undefined}
    >
      <svg className={styles.clouds} viewBox="0 0 400 166" aria-hidden="true" focusable="false">
        <path d="M23 123c0-7 5-12 12-12 3-10 16-13 23-6 3 2 4 5 5 7 10-1 15 4 15 10 0 4-3 7-7 7H31c-5 0-8-2-8-6Z" />
        <path d="M228 28c0-5 4-9 9-9 2-8 13-9 18-4 2 2 3 3 3 5 8-1 13 3 13 8 0 3-3 5-6 5h-31c-4 0-6-2-6-5Z" />
        <path d="M318 110c0-8 6-15 14-15 3-12 18-16 27-7 3 3 4 6 5 8 10-1 17 5 17 12 0 5-4 8-9 8h-46c-5 0-8-2-8-6Z" />
      </svg>
      {complete && (
        <svg className={styles.rainbow} viewBox="0 0 280 120" aria-hidden="true" focusable="false">
          <path d="M24 112a116 101 0 0 1 232 0" stroke="#f38fab" />
          <path d="M33 112a107 92 0 0 1 214 0" stroke="#f8b968" />
          <path d="M42 112a98 83 0 0 1 196 0" stroke="#f4db73" />
          <path d="M51 112a89 74 0 0 1 178 0" stroke="#79cfab" />
          <path d="M60 112a80 65 0 0 1 160 0" stroke="#a690f4" />
        </svg>
      )}

      {tiles ? (
        <ul className={styles.tiles} aria-label="Available balloon letters" data-dense={tiles.length > 8}>
          {tiles.map(({ id, label }, index) => {
            const used = accepted.includes(id);
            const burst = used && id === picked && id === accepted.at(-1);
            return (
              <li
                className={styles.tile}
                key={id}
                data-used={used}
                data-reaction={id === picked ? reaction : "idle"}
                style={{ "--balloon-color": colors[index % colors.length], "--balloon-delay": `${index * -0.61}s` } as CSSProperties}
              >
                <button
                  type="button"
                  disabled={disabled || used || complete}
                  aria-label={`Pick letter ${label}`}
                  ref={(element) => {
                    if (element) balloons.current.set(id, element);
                    else balloons.current.delete(id);
                  }}
                  onClick={() => onPick(id)}
                >
                  <span className={styles.motion} key={id === picked ? eventId : undefined}>
                    <Balloon label={label} color={colors[index % colors.length]} />
                  </span>
                </button>
                {burst && <span className={styles.burst} key={eventId} aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      ) : !solution && (
        <div className={styles.scenery} aria-hidden="true">
          {colors.slice(0, 5).map((color) => <Balloon key={color} color={color} />)}
        </div>
      )}

      {letters.length > 0 && (
        <ol className={styles.slots} aria-label="Word letters">
          {letters.map((letter, index) => (
            <li
              key={index}
              aria-label={`Letter ${index + 1}, ${letter || "blank"}`}
              data-filled={Boolean(letter)}
              ref={(element) => {
                if (element) slots.current.set(index, element);
                else slots.current.delete(index);
              }}
            >
              <span aria-hidden="true">{letter}</span>
            </li>
          ))}
        </ol>
      )}
      {solution && !solvedLetters && <p className={styles.solution}>{solvedWord}</p>}
      {spelling && !complete && <p className={styles.tip}>Pop the letters in order.</p>}
      {spelling && (
        <p className="sr-only" role="status">
          {complete ? "Word complete." : `${accepted.length} of ${spelling.length} letters placed.`}
          {spelling.mistakes ? ` ${spelling.mistakes} ${spelling.mistakes === 1 ? "mistake" : "mistakes"}.` : ""}
        </p>
      )}
      <span className={styles.flight} ref={flying} aria-hidden="true" />
    </div>
  );
}
