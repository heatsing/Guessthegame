import type { Song } from "./catalog";
import { melodyNotes } from "./game";

/** Play a newly synthesized arrangement, never an external recording. */
export function playMelody(context: AudioContext, song: Song, seconds: number) {
  const start = context.currentTime + 0.025;
  const bus = context.createGain();
  bus.gain.value = 0.48;
  bus.connect(context.destination);
  const oscillators: OscillatorNode[] = [];
  const notes = melodyNotes(song);
  let offset = 0;
  let i = 0;
  while (offset < seconds - 0.001) {
    const note = notes[i++ % notes.length];
    const available = Math.min(note.seconds, seconds - offset);
    if (note.frequency && available > 0.009) {
      const t = start + offset;
      const end = t + available * 0.94;
      // A gentle struck-key timbre built from sine partials and a short envelope.
      for (const [harmonic, strength] of [[1, 0.48], [2, 0.16], [3, 0.055], [4, 0.025]]) {
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = "sine";
        osc.frequency.value = note.frequency * harmonic;
        const attack = Math.min(0.012, available / 4);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(strength, t + attack);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, strength * 0.15), Math.max(t + attack + 0.001, end - Math.min(0.045, available / 4)));
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        osc.connect(gain); gain.connect(bus);
        osc.start(t); osc.stop(end + 0.004);
        oscillators.push(osc);
      }
    }
    offset += note.seconds;
  }
  return () => {
    for (const osc of oscillators) { try { osc.stop(); } catch { /* already stopped */ } }
    bus.disconnect();
  };
}
