import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPage } from '../helpers/page';
import { stubIntersectionObserver, IntersectionObserverStub } from '../helpers/browserStubs';
import { initPrintButton } from '../../src/modules/chrome';
import { initReveal } from '../../src/modules/reveal';

describe('page structure', () => {
  beforeEach(loadPage);

  it('has every section the nav promises', () => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-nav-links] a')];
    expect(links.length).toBe(7);
    for (const link of links) {
      const id = (link.getAttribute('href') ?? '').slice(1);
      expect(document.getElementById(id), `missing section #${id}`).not.toBeNull();
    }
  });

  it('covers the required guide sections', () => {
    const ids = ['before-you-start', 'equipment', 'holding', 'soothing', 'swaddling', 'ask-your-team', 'references'];
    for (const id of ids) {
      expect(document.getElementById(id), `missing #${id}`).not.toBeNull();
    }
  });

  it('lists the three reference resources with safe external links', () => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('#references .resource__link')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'https://familynursing.ucsf.edu/file/comfy-pdf-english-dec-17pdf',
      'https://raisingchildren.net.au/newborns/premature-babies-sick-babies/connecting-communicating/helping-baby-feel-calm-in-the-nicu',
      'https://www.tandfonline.com/doi/full/10.1080/14767058.2026.2648898#abstract',
    ]);
    for (const link of links) {
      expect(link.target).toBe('_blank');
      expect(link.rel).toContain('noopener');
      expect(link.querySelector('.resource__title')?.textContent?.trim()).toBeTruthy();
    }
  });

  it('has exactly one h1', () => {
    expect(document.querySelectorAll('h1')).toHaveLength(1);
  });

  it('gives every image alt text', () => {
    for (const img of document.querySelectorAll('img')) {
      expect(img.getAttribute('alt'), `img ${img.getAttribute('src')} lacks alt`).toBeTruthy();
    }
  });

  it('opens external links without leaking the opener', () => {
    const external = [...document.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]')];
    expect(external.length).toBeGreaterThan(0);
    for (const link of external) {
      expect(link.rel).toContain('noopener');
    }
  });

  it('keeps the footer credit free of hyphens and dashes', () => {
    const meta = document.querySelector('.site-footer__meta')?.textContent ?? '';
    expect(meta).toContain('ENGL2120 Professional and Technical Communication');
    expect(meta).not.toMatch(/[-–—]/);
  });
});

describe('print button', () => {
  it('is hidden until JS wires it, then triggers window.print', () => {
    loadPage();
    const button = document.querySelector<HTMLButtonElement>('[data-print-button]');
    if (!button) throw new Error('print button missing');
    expect(button.hidden).toBe(true);

    const print = vi.fn();
    Object.defineProperty(window, 'print', { configurable: true, writable: true, value: print });
    initPrintButton(document);

    expect(button.hidden).toBe(false);
    button.click();
    expect(print).toHaveBeenCalledTimes(1);
  });
});

describe('reveal on scroll', () => {
  it('marks elements revealed once they intersect, and staggers siblings', () => {
    loadPage();
    stubIntersectionObserver();
    initReveal(document);

    const observer = IntersectionObserverStub.instances[0];
    if (!observer) throw new Error('IntersectionObserver was not constructed');

    const cards = [...document.querySelectorAll<HTMLElement>('.card-grid [data-reveal]')];
    expect(cards.length).toBeGreaterThanOrEqual(4);
    expect(cards.map((card) => card.style.getPropertyValue('--reveal-index'))).toEqual(
      cards.map((_, index) => String(index)),
    );

    expect(cards[0]!.classList.contains('is-revealed')).toBe(false);
    observer.intersect([cards[0]!]);
    expect(cards[0]!.classList.contains('is-revealed')).toBe(true);
    expect(cards[1]!.classList.contains('is-revealed')).toBe(false);
  });
});
