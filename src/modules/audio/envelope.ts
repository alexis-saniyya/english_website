/** A point on a gain envelope: linear gain at `time` seconds from playback start. */
export interface EnvelopePoint {
  time: number;
  gain: number;
}

/**
 * Apply an envelope to an AudioParam starting at `startTime`, as linear ramps.
 * Shared by every voice so scheduling stays consistent and testable.
 */
export function applyEnvelope(param: AudioParam, points: readonly EnvelopePoint[], startTime: number): void {
  param.setValueAtTime(0, startTime);
  for (const point of points) {
    param.linearRampToValueAtTime(point.gain, startTime + point.time);
  }
}

/** Total duration of an envelope in seconds (time of its final point). */
export function envelopeDuration(points: readonly EnvelopePoint[]): number {
  return points.length > 0 ? points[points.length - 1]!.time : 0;
}
