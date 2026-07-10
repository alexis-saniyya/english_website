import { beforeEach, describe, expect, it } from 'vitest';
import { loadPage } from '../helpers/page';
import { mockRect, stubImmediateRaf, stubMatchMedia } from '../helpers/browserStubs';
import { initScrollScenes } from '../../src/modules/scrollScene';

describe('scroll scenes on the real page', () => {
  beforeEach(() => {
    loadPage();
    stubImmediateRaf();
    Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  });

  it('pins the swaddle scene and advances its step with scroll', () => {
    stubMatchMedia(false);
    const scene = document.querySelector<HTMLElement>('[data-scene-mode="steps"]');
    if (!scene) throw new Error('steps scene missing');

    // Track is 4000px tall; sticky viewport is 800px, so travel is 3200px.
    // Scrolled 1700px in → progress 0.53 → step 2 of 4.
    mockRect(scene, { top: -1700, height: 4000 });
    const teardown = initScrollScenes(document);

    expect(scene.classList.contains('scene--pinned')).toBe(true);
    expect(scene.dataset['sceneStep']).toBe('2');

    // Scroll further: 3100px in → progress 0.97 → final step.
    mockRect(scene, { top: -3100, height: 4000 });
    window.dispatchEvent(new Event('scroll'));
    expect(scene.dataset['sceneStep']).toBe('3');

    teardown();
    expect(scene.classList.contains('scene--pinned')).toBe(false);
    expect(scene.dataset['sceneStep']).toBeUndefined();
  });

  it('writes --scene-progress on the hero as it scrolls away', () => {
    stubMatchMedia(false);
    const hero = document.querySelector<HTMLElement>('[data-scene-mode="progress"]');
    if (!hero) throw new Error('hero scene missing');

    mockRect(hero, { top: -300, height: 600 });
    initScrollScenes(document);

    expect(hero.style.getPropertyValue('--scene-progress')).toBe('0.5000');
  });

  it('stays static when the user prefers reduced motion', () => {
    stubMatchMedia(true);
    const scene = document.querySelector<HTMLElement>('[data-scene-mode="steps"]');
    if (!scene) throw new Error('steps scene missing');

    mockRect(scene, { top: -1700, height: 4000 });
    initScrollScenes(document);

    expect(scene.classList.contains('scene--pinned')).toBe(false);
    expect(scene.dataset['sceneStep']).toBeUndefined();
  });
});
