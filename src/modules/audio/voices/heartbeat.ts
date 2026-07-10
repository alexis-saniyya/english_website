import type { Voice, VoiceHandle } from '../engine';
import { applyEnvelope, envelopeDuration, type EnvelopePoint } from '../envelope';

/**
 * A resting parent heartbeat: soft low "lub-dub" thumps at a calm tempo,
 * the sound a baby hears held against a chest during skin-to-skin.
 */

export interface HeartbeatOptions {
  beats: number;
  /** Beats per minute; NICU-calm, around a resting adult rate. */
  bpm: number;
  /** Peak gain of the first thump ("lub"). */
  lubGain: number;
  /** Peak gain of the second thump ("dub"), slightly softer. */
  dubGain: number;
}

const THUMP_ATTACK = 0.02;
const THUMP_DECAY = 0.14;
const DUB_OFFSET = 0.24;

function thump(points: EnvelopePoint[], at: number, peak: number): void {
  points.push(
    { time: at, gain: 0 },
    { time: at + THUMP_ATTACK, gain: peak },
    { time: at + THUMP_ATTACK + THUMP_DECAY, gain: 0 },
  );
}

/**
 * Build the full gain envelope for a run of heartbeats. Each beat is a pair
 * of thumps: a fuller "lub" and a softer "dub" a moment later.
 * Pure and unit-tested.
 */
export function buildHeartbeatEnvelope({ beats, bpm, lubGain, dubGain }: HeartbeatOptions): EnvelopePoint[] {
  const beatLength = 60 / bpm;
  const points: EnvelopePoint[] = [];
  for (let beat = 0; beat < beats; beat += 1) {
    const start = beat * beatLength;
    thump(points, start, lubGain);
    thump(points, start + DUB_OFFSET, dubGain);
  }
  points.push({ time: beats * beatLength, gain: 0 });
  return points;
}

const OPTIONS: HeartbeatOptions = { beats: 170, bpm: 58, lubGain: 0.4, dubGain: 0.28 };

export const heartbeatVoice: Voice = {
  start(context, output, onEnded): VoiceHandle {
    // A low sine drone shaped into thumps by the gain envelope.
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = 58;

    // Gentle lowpass keeps any edge out of the thump.
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;

    const gain = context.createGain();
    const now = context.currentTime;
    const envelope = buildHeartbeatEnvelope(OPTIONS);
    applyEnvelope(gain.gain, envelope, now);

    oscillator.connect(filter).connect(gain).connect(output);
    oscillator.start();
    oscillator.stop(now + envelopeDuration(envelope));
    oscillator.onended = onEnded;

    return {
      stop() {
        const at = context.currentTime;
        gain.gain.cancelScheduledValues(at);
        gain.gain.setTargetAtTime(0, at, 0.08);
        oscillator.onended = null;
        oscillator.stop(at + 0.4);
      },
    };
  },
};
