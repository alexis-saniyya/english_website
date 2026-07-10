import type { Voice, VoiceHandle } from '../engine';

/**
 * A quiet, original lullaby phrase on soft sine tones. The melody stays in a
 * pentatonic-friendly range so every note lands consonant and unhurried.
 */

export interface LullabyNote {
  /** Seconds from the start of playback. */
  time: number;
  /** Fundamental frequency in Hz. */
  frequency: number;
  /** Sounding length in seconds. */
  duration: number;
}

export interface LullabyOptions {
  /** How many times the phrase repeats. */
  repeats: number;
  /** Seconds per beat; slow and rocking. */
  beatLength: number;
}

/** Note frequencies (equal temperament) used by the phrase. */
const C4 = 261.63;
const D4 = 293.66;
const E4 = 329.63;
const G4 = 392.0;
const A4 = 440.0;

/** One gentle phrase: [frequency, beats]. Rises softly, settles back home. */
const PHRASE: ReadonlyArray<readonly [number, number]> = [
  [E4, 1],
  [G4, 1],
  [A4, 2],
  [G4, 1],
  [E4, 1],
  [D4, 2],
  [C4, 1],
  [D4, 1],
  [E4, 3],
];

/** Total length of one phrase in beats. */
export function phraseBeats(): number {
  return PHRASE.reduce((total, [, beats]) => total + beats, 0);
}

/**
 * Build the note schedule for the whole lullaby. Pure and unit-tested;
 * the player turns each entry into one soft oscillator.
 */
export function buildLullabyScore({ repeats, beatLength }: LullabyOptions): LullabyNote[] {
  const notes: LullabyNote[] = [];
  const phraseLength = phraseBeats() * beatLength;
  for (let repeat = 0; repeat < repeats; repeat += 1) {
    let cursor = repeat * phraseLength;
    for (const [frequency, beats] of PHRASE) {
      notes.push({ time: cursor, frequency, duration: beats * beatLength });
      cursor += beats * beatLength;
    }
  }
  return notes;
}

/** Total duration of a score in seconds. */
export function scoreDuration(notes: readonly LullabyNote[]): number {
  const last = notes[notes.length - 1];
  return last ? last.time + last.duration : 0;
}

const OPTIONS: LullabyOptions = { repeats: 12, beatLength: 0.8 };
const NOTE_GAIN = 0.09;
const ATTACK = 0.06;

export const lullabyVoice: Voice = {
  start(context, output, onEnded): VoiceHandle {
    const now = context.currentTime;
    const score = buildLullabyScore(OPTIONS);
    const master = context.createGain();
    master.gain.value = 1;
    master.connect(output);

    const oscillators: OscillatorNode[] = [];
    for (const note of score) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = note.frequency;

      const gain = context.createGain();
      const start = now + note.time;
      const release = Math.min(0.3, note.duration * 0.4);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(NOTE_GAIN, start + ATTACK);
      gain.gain.setValueAtTime(NOTE_GAIN, start + note.duration - release);
      gain.gain.linearRampToValueAtTime(0, start + note.duration);

      oscillator.connect(gain).connect(master);
      oscillator.start(start);
      oscillator.stop(start + note.duration);
      oscillators.push(oscillator);
    }

    const last = oscillators[oscillators.length - 1];
    if (last) last.onended = onEnded;

    return {
      stop() {
        const at = context.currentTime;
        master.gain.cancelScheduledValues(at);
        master.gain.setTargetAtTime(0, at, 0.08);
        for (const oscillator of oscillators) {
          oscillator.onended = null;
          try {
            oscillator.stop(at + 0.4);
          } catch {
            // Oscillators whose scheduled start is in the future throw on
            // stop() in some engines once already stopped; safe to ignore.
          }
        }
      },
    };
  },
};
