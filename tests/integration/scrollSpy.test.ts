import { beforeEach, describe, expect, it } from 'vitest';
import { loadPage } from '../helpers/page';
import { mockRect, setScrollY, stubImmediateRaf } from '../helpers/browserStubs';
import { initScrollSpy } from '../../src/modules/scrollSpy';

const SECTION_TOPS: Record<string, number> = {
  'before-you-start': 900,
  equipment: 2000,
  holding: 3400,
  soothing: 4800,
  swaddling: 6200,
  'ask-your-team': 9000,
  references: 11000,
};

function activeLink(): string | null {
  const link = document.querySelector<HTMLAnchorElement>('[data-nav-links] a[aria-current="true"]');
  return link ? (link.getAttribute('href') ?? '').slice(1) : null;
}

describe('scroll spy on the real page', () => {
  beforeEach(() => {
    loadPage();
    stubImmediateRaf();
    // Fix each section's document position; viewport-relative top follows scrollY.
    for (const [id, documentTop] of Object.entries(SECTION_TOPS)) {
      const section = document.getElementById(id);
      if (!section) throw new Error(`missing #${id}`);
      mockRect(section, () => ({ top: documentTop - window.scrollY, height: 1000 }));
    }
  });

  it('highlights nothing while the reader is still in the hero', () => {
    setScrollY(0);
    initScrollSpy(document);
    expect(activeLink()).toBeNull();
  });

  it('follows the reader from section to section', () => {
    setScrollY(0);
    initScrollSpy(document);

    setScrollY(1000);
    window.dispatchEvent(new Event('scroll'));
    expect(activeLink()).toBe('before-you-start');

    setScrollY(2100);
    window.dispatchEvent(new Event('scroll'));
    expect(activeLink()).toBe('equipment');

    setScrollY(50000);
    window.dispatchEvent(new Event('scroll'));
    expect(activeLink()).toBe('references');
  });

  it('marks exactly one link current at a time', () => {
    setScrollY(6500);
    initScrollSpy(document);
    expect(document.querySelectorAll('[data-nav-links] a[aria-current="true"]')).toHaveLength(1);
  });
});
