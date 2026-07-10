/** Clamp `value` into the inclusive range [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Clamp into [0, 1]. */
export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

/**
 * Linear progress of `scrolled` through a total `travel` distance,
 * clamped to [0, 1]. A non-positive travel yields 0 (nothing to traverse).
 */
export function progressThrough(scrolled: number, travel: number): number {
  if (travel <= 0) return 0;
  return clamp01(scrolled / travel);
}

/**
 * Map a continuous 0..1 progress onto a discrete step index in [0, stepCount - 1].
 * Progress of exactly 1 stays on the last step.
 */
export function progressToStep(progress: number, stepCount: number): number {
  if (stepCount <= 0) return 0;
  return clamp(Math.floor(clamp01(progress) * stepCount), 0, stepCount - 1);
}
