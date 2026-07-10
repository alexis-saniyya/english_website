import { beforeEach, describe, expect, it } from 'vitest';
import { loadPage } from '../helpers/page';
import { fakeContextFactory } from '../helpers/fakeAudio';
import { SoundManager } from '../../src/modules/audio/engine';
import { initSounds } from '../../src/modules/audio/init';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function button(id: string): HTMLButtonElement {
  const element = document.querySelector<HTMLButtonElement>(`[data-sound-toggle="${id}"]`);
  if (!element) throw new Error(`No sound button for ${id}`);
  return element;
}

describe('sound players wired to the real page', () => {
  let manager: SoundManager;

  beforeEach(() => {
    loadPage();
    manager = new SoundManager(fakeContextFactory().factory);
    initSounds(document, manager);
  });

  it('offers three distinct comfort sounds (multimodal requirement)', () => {
    const ids = [...document.querySelectorAll<HTMLElement>('[data-sound-toggle]')].map(
      (el) => el.dataset['soundToggle'],
    );
    expect(ids.sort()).toEqual(['heartbeat', 'lullaby', 'shush']);
  });

  it('clicking a sound starts it and updates pressed state, label, and bars', async () => {
    const shush = button('shush');
    expect(shush.getAttribute('aria-pressed')).toBe('false');

    shush.click();
    await flush();

    expect(manager.activeId).toBe('shush');
    expect(shush.getAttribute('aria-pressed')).toBe('true');
    expect(shush.closest('.sound')?.classList.contains('is-playing')).toBe(true);
    expect(shush.querySelector('[data-sound-label]')?.textContent).toBe('Pause the shush');
  });

  it('starting a second sound stops the first, so sounds never stack', async () => {
    button('shush').click();
    await flush();
    button('heartbeat').click();
    await flush();

    expect(manager.activeId).toBe('heartbeat');
    expect(button('shush').getAttribute('aria-pressed')).toBe('false');
    expect(button('shush').closest('.sound')?.classList.contains('is-playing')).toBe(false);
    expect(button('heartbeat').getAttribute('aria-pressed')).toBe('true');
  });

  it('clicking the active sound stops it and restores the idle label', async () => {
    const lullaby = button('lullaby');
    lullaby.click();
    await flush();
    lullaby.click();
    await flush();

    expect(manager.activeId).toBeNull();
    expect(lullaby.getAttribute('aria-pressed')).toBe('false');
    expect(lullaby.querySelector('[data-sound-label]')?.textContent).toBe('End with a soft lullaby');
  });

  it('reuses one AudioContext across every sound', async () => {
    const { factory, created } = fakeContextFactory();
    loadPage();
    const freshManager = new SoundManager(factory);
    initSounds(document, freshManager);

    button('shush').click();
    await flush();
    button('heartbeat').click();
    await flush();
    button('lullaby').click();
    await flush();

    expect(created).toHaveLength(1);
  });
});
