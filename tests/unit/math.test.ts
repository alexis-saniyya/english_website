import { describe, expect, it } from 'vitest';
import { clamp, clamp01, progressThrough, progressToStep } from '../../src/utils/math';

describe('clamp', () => {
  it('returns the value when inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('clamps below the minimum', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  it('clamps above the maximum', () => {
    expect(clamp(42, 0, 10)).toBe(10);
  });
});

describe('clamp01', () => {
  it('bounds to the unit interval', () => {
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.5)).toBe(0.5);
    expect(clamp01(1.5)).toBe(1);
  });
});

describe('progressThrough', () => {
  it('is 0 before travel begins', () => {
    expect(progressThrough(-100, 1000)).toBe(0);
  });

  it('is proportional mid-travel', () => {
    expect(progressThrough(250, 1000)).toBe(0.25);
  });

  it('caps at 1 past the end', () => {
    expect(progressThrough(1400, 1000)).toBe(1);
  });

  it('handles zero or negative travel without dividing by zero', () => {
    expect(progressThrough(50, 0)).toBe(0);
    expect(progressThrough(50, -10)).toBe(0);
  });
});

describe('progressToStep', () => {
  it('maps quarters of progress onto four steps', () => {
    expect(progressToStep(0, 4)).toBe(0);
    expect(progressToStep(0.24, 4)).toBe(0);
    expect(progressToStep(0.25, 4)).toBe(1);
    expect(progressToStep(0.6, 4)).toBe(2);
    expect(progressToStep(0.99, 4)).toBe(3);
  });

  it('keeps full progress on the final step instead of overflowing', () => {
    expect(progressToStep(1, 4)).toBe(3);
  });

  it('tolerates out-of-range progress and empty step counts', () => {
    expect(progressToStep(-1, 4)).toBe(0);
    expect(progressToStep(2, 4)).toBe(3);
    expect(progressToStep(0.5, 0)).toBe(0);
  });
});
