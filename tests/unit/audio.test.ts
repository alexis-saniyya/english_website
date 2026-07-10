import { describe, expect, it } from 'vitest';
import { envelopeDuration, type EnvelopePoint } from '../../src/modules/audio/envelope';
import { buildShushEnvelope } from '../../src/modules/audio/voices/shush';
import { buildHeartbeatEnvelope } from '../../src/modules/audio/voices/heartbeat';
import { buildLullabyScore, phraseBeats, scoreDuration } from '../../src/modules/audio/voices/lullaby';

function expectMonotonicTimes(points: readonly EnvelopePoint[]): void {
  for (let i = 1; i < points.length; i += 1) {
    expect(points[i]!.time).toBeGreaterThanOrEqual(points[i - 1]!.time);
  }
}

describe('buildShushEnvelope', () => {
  const options = { cycles: 3, cycleDuration: 2, peakGain: 0.12 };

  it('starts and ends in silence', () => {
    const envelope = buildShushEnvelope(options);
    expect(envelope[0]).toEqual({ time: 0, gain: 0 });
    expect(envelope.at(-1)).toEqual({ time: 6, gain: 0 });
  });

  it('produces non-decreasing times so audio scheduling never rewinds', () => {
    expectMonotonicTimes(buildShushEnvelope(options));
  });

  it('swells to the peak once per cycle', () => {
    const envelope = buildShushEnvelope(options);
    const peaks = envelope.filter((point) => point.gain === options.peakGain);
    expect(peaks).toHaveLength(options.cycles);
  });

  it('never exceeds the requested peak gain (whisper-quiet by contract)', () => {
    for (const point of buildShushEnvelope({ cycles: 10, cycleDuration: 2.4, peakGain: 0.12 })) {
      expect(point.gain).toBeLessThanOrEqual(0.12);
      expect(point.gain).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('buildHeartbeatEnvelope', () => {
  const options = { beats: 4, bpm: 60, lubGain: 0.4, dubGain: 0.28 };

  it('spaces beats by the tempo', () => {
    const envelope = buildHeartbeatEnvelope(options);
    const lubStarts = envelope.filter((p, i) => p.gain === 0 && envelope[i + 1]?.gain === options.lubGain);
    expect(lubStarts.map((p) => p.time)).toEqual([0, 1, 2, 3]);
  });

  it('plays two thumps per beat, the second softer than the first', () => {
    const envelope = buildHeartbeatEnvelope(options);
    expect(envelope.filter((p) => p.gain === options.lubGain)).toHaveLength(options.beats);
    expect(envelope.filter((p) => p.gain === options.dubGain)).toHaveLength(options.beats);
    expect(options.dubGain).toBeLessThan(options.lubGain);
  });

  it('produces non-decreasing times at NICU-calm tempos', () => {
    expectMonotonicTimes(buildHeartbeatEnvelope({ beats: 170, bpm: 58, lubGain: 0.4, dubGain: 0.28 }));
  });

  it('ends in silence exactly at the last beat boundary', () => {
    const envelope = buildHeartbeatEnvelope(options);
    expect(envelope.at(-1)).toEqual({ time: 4, gain: 0 });
    expect(envelopeDuration(envelope)).toBe(4);
  });
});

describe('buildLullabyScore', () => {
  const options = { repeats: 2, beatLength: 0.8 };

  it('lays notes back to back with no gaps or overlaps within a phrase', () => {
    const score = buildLullabyScore({ repeats: 1, beatLength: 0.8 });
    for (let i = 1; i < score.length; i += 1) {
      expect(score[i]!.time).toBeCloseTo(score[i - 1]!.time + score[i - 1]!.duration, 10);
    }
  });

  it('repeats the phrase the requested number of times', () => {
    const one = buildLullabyScore({ repeats: 1, beatLength: 0.8 });
    const two = buildLullabyScore(options);
    expect(two).toHaveLength(one.length * 2);
    expect(scoreDuration(two)).toBeCloseTo(scoreDuration(one) * 2, 10);
  });

  it('stays in a soft singable range', () => {
    for (const note of buildLullabyScore(options)) {
      expect(note.frequency).toBeGreaterThanOrEqual(200);
      expect(note.frequency).toBeLessThanOrEqual(500);
      expect(note.duration).toBeGreaterThan(0);
    }
  });

  it('spans phraseBeats() beats per repeat', () => {
    const score = buildLullabyScore({ repeats: 1, beatLength: 1 });
    expect(scoreDuration(score)).toBeCloseTo(phraseBeats(), 10);
  });
});
