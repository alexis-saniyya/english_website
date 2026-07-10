import type { Voice, VoiceHandle } from '../engine';
import { applyEnvelope, envelopeDuration, type EnvelopePoint } from '../envelope';

/**
 * A soft, synthesized "shhh": band-filtered noise swelling in a slow,
 * breath-like rhythm, generated on-device so no audio files ship.
 */

export interface ShushOptions {
  cycles: number;
  /** Length of one shush breath in seconds. */
  cycleDuration: number;
  /** Peak loudness (kept whisper-quiet by default). */
  peakGain: number;
}

/**
 * Build the gain envelope for a run of shush cycles. Each cycle swells from
 * silence to the peak and eases back down, like a long exhaled "shhhhh".
 * Pure and unit-tested; the audio graph consumes its points verbatim.
 */
export function buildShushEnvelope({ cycles, cycleDuration, peakGain }: ShushOptions): EnvelopePoint[] {
  const points: EnvelopePoint[] = [{ time: 0, gain: 0 }];
  for (let cycle = 0; cycle < cycles; cycle += 1) {
    const start = cycle * cycleDuration;
    points.push(
      { time: start + cycleDuration * 0.25, gain: peakGain },
      { time: start + cycleDuration * 0.7, gain: peakGain * 0.75 },
      { time: start + cycleDuration * 0.95, gain: peakGain * 0.05 },
    );
  }
  points.push({ time: cycles * cycleDuration, gain: 0 });
  return points;
}

const OPTIONS: ShushOptions = { cycles: 90, cycleDuration: 2.4, peakGain: 0.12 };

export const shushVoice: Voice = {
  start(context, output, onEnded): VoiceHandle {
    // Two seconds of looping white noise as the raw material.
    const sampleRate = context.sampleRate;
    const buffer = context.createBuffer(1, sampleRate * 2, sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i += 1) {
      channel[i] = Math.random() * 2 - 1;
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    // Band-pass around 2.5 kHz reads as a human "shhh" rather than static.
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2500;
    filter.Q.value = 0.9;

    const gain = context.createGain();
    const now = context.currentTime;
    const envelope = buildShushEnvelope(OPTIONS);
    applyEnvelope(gain.gain, envelope, now);

    source.connect(filter).connect(gain).connect(output);
    source.start();
    source.stop(now + envelopeDuration(envelope));
    source.onended = onEnded;

    return {
      stop() {
        // Quick fade-out avoids a click on stop.
        const at = context.currentTime;
        gain.gain.cancelScheduledValues(at);
        gain.gain.setTargetAtTime(0, at, 0.08);
        source.onended = null;
        source.stop(at + 0.4);
      },
    };
  },
};
