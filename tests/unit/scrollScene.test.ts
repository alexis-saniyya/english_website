import { describe, expect, it } from 'vitest';
import { pinnedSceneProgress, flowSceneProgress } from '../../src/modules/scrollScene';

describe('pinnedSceneProgress', () => {
  const viewport = 800;
  const height = 4000; // tall scroll track with a pinned viewport inside

  it('is 0 while the scene top is still below or at the viewport top', () => {
    expect(pinnedSceneProgress({ top: 300, height, viewport })).toBe(0);
    expect(pinnedSceneProgress({ top: 0, height, viewport })).toBe(0);
  });

  it('progresses as the track scrolls beneath the pinned viewport', () => {
    // Travel distance is height - viewport = 3200; scrolled 1600 → halfway.
    expect(pinnedSceneProgress({ top: -1600, height, viewport })).toBe(0.5);
  });

  it('reaches exactly 1 when the track bottom meets the viewport bottom', () => {
    expect(pinnedSceneProgress({ top: -3200, height, viewport })).toBe(1);
    expect(pinnedSceneProgress({ top: -9999, height, viewport })).toBe(1);
  });

  it('yields 0 when the scene is shorter than the viewport', () => {
    expect(pinnedSceneProgress({ top: -100, height: 500, viewport: 800 })).toBe(0);
  });
});

describe('flowSceneProgress', () => {
  it('tracks how far the element has scrolled toward off-screen', () => {
    expect(flowSceneProgress({ top: 0, height: 600, viewport: 800 })).toBe(0);
    expect(flowSceneProgress({ top: -300, height: 600, viewport: 800 })).toBe(0.5);
    expect(flowSceneProgress({ top: -600, height: 600, viewport: 800 })).toBe(1);
  });
});
