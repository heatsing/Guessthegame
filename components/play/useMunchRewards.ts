import { useEffect, useRef, useState } from "react";

export type MunchFeedback = "correct" | "wrong" | "skipped";

type Rewards = { stars: number; streaks: Record<string, number>; awarded: string[] };

const rewardsKey = "guess-the-game:munch:rewards:v1";
const soundKey = "guess-the-game:munch:sound:v1";
const emptyRewards: Rewards = { stars: 0, streaks: {}, awarded: [] };
export const bonusStreak = 3;

function readRewards(): Rewards | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(rewardsKey) ?? "null");
    if (!saved || typeof saved !== "object") return null;
    const { stars, streaks, awarded } = saved as Partial<Rewards>;
    if (typeof stars !== "number" || !Number.isSafeInteger(stars) || stars < 0) return null;
    return {
      stars,
      streaks: streaks && typeof streaks === "object" ? Object.fromEntries(
        Object.entries(streaks).filter(([, value]) => Number.isSafeInteger(value) && value >= 0),
      ) : {},
      awarded: Array.isArray(awarded) ? awarded.filter(id => typeof id === "string").slice(-128) : [],
    };
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The active game still tracks its progress when storage is unavailable.
  }
}

function playChime(context: AudioContext, pitches: number[], wave: OscillatorType) {
  if (context.state !== "running") return;
  pitches.forEach((pitch, index) => {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const start = context.currentTime + index * 0.085;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(pitch, start);
    volume.gain.setValueAtTime(0.001, start);
    volume.gain.exponentialRampToValueAtTime(0.12, start + 0.014);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.21);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.23);
  });
}

export function useMunchRewards(gameSlug: string) {
  const [rewards, setRewards] = useState(emptyRewards);
  const [sound, setSound] = useState(false);
  const latest = useRef(emptyRewards);
  const soundEnabled = useRef(false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const saved = readRewards();
      if (saved) {
        latest.current = saved;
        setRewards(saved);
      }
      try {
        soundEnabled.current = localStorage.getItem(soundKey) === "on";
        setSound(soundEnabled.current);
      } catch {
        // Sound begins muted if the preference cannot be read.
      }
    });
    return () => {
      active = false;
      void audio.current?.close().catch(() => undefined);
      audio.current = null;
    };
  }, []);

  function prepareAudio() {
    if (!soundEnabled.current) return;
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume().catch(() => undefined);
    } catch {
      // Audio capability does not affect the round.
    }
  }

  function toggleSound() {
    soundEnabled.current = !soundEnabled.current;
    setSound(soundEnabled.current);
    writeStorage(soundKey, soundEnabled.current ? "on" : "off");
    if (soundEnabled.current) prepareAudio();
    else void audio.current?.suspend().catch(() => undefined);
  }

  function record(roundId: string, feedback: MunchFeedback) {
    const previous = readRewards() ?? latest.current;
    if (previous.awarded.includes(roundId)) return 0;
    const correct = feedback === "correct";
    const streak = correct ? (previous.streaks[gameSlug] ?? 0) + 1 : 0;
    const earned = correct ? (streak % bonusStreak === 0 ? 3 : 1) : 0;
    const next = {
      stars: previous.stars + earned,
      streaks: { ...previous.streaks, [gameSlug]: streak },
      awarded: correct ? [...previous.awarded, roundId].slice(-128) : previous.awarded,
    };
    latest.current = next;
    setRewards(next);
    writeStorage(rewardsKey, JSON.stringify(next));

    if (soundEnabled.current && audio.current) {
      if (correct) playChime(audio.current, earned === 3 ? [523, 659, 784, 1047] : [523, 659, 784], "sine");
      if (feedback === "wrong") playChime(audio.current, [293, 196], "triangle");
    }
    return earned;
  }

  return { stars: rewards.stars, streak: rewards.streaks[gameSlug] ?? 0, sound, toggleSound, prepareAudio, record };
}
