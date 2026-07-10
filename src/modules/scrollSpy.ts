import { rafThrottle } from '../utils/raf';

/**
 * Scroll spy: highlights the nav link for the section currently in view,
 * so a tired parent always knows where they are in the guide.
 */

export interface SectionPosition {
  id: string;
  /** Document-space top of the section (element top + page scroll). */
  top: number;
}

/**
 * Pick the id of the last section whose top sits at or above the reading
 * line (`scrollY + offset`). Returns null when the reader is above them all.
 * Assumes `sections` is sorted by document position, as querySelectorAll yields.
 */
export function selectActiveId(sections: readonly SectionPosition[], scrollY: number, offset: number): string | null {
  const line = scrollY + offset;
  let active: string | null = null;
  for (const section of sections) {
    if (section.top <= line) active = section.id;
  }
  return active;
}

/**
 * Keep the active pill visible inside the horizontally scrollable link row.
 * Adjusts the row's own scrollLeft rather than using scrollIntoView, which
 * would cancel any in-flight smooth page scroll (e.g. after a nav click).
 */
function keepLinkVisible(link: HTMLElement): void {
  const row = link.parentElement?.parentElement;
  if (!row || row.scrollWidth <= row.clientWidth) return;

  const rowRect = row.getBoundingClientRect();
  const linkRect = link.getBoundingClientRect();
  if (linkRect.left < rowRect.left) {
    row.scrollLeft += linkRect.left - rowRect.left - 16;
  } else if (linkRect.right > rowRect.right) {
    row.scrollLeft += linkRect.right - rowRect.right + 16;
  }
}

export function initScrollSpy(root: Document = document): void {
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-nav-links] a[href^="#"]')];
  if (links.length === 0) return;

  const sections = links
    .map((link) => root.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter((section): section is HTMLElement => section !== null);

  const linkById = new Map(links.map((link) => [decodeURIComponent(link.hash.slice(1)), link]));

  const update = rafThrottle(() => {
    // Read the nav height once per frame; +24px puts the trigger line just
    // below the sticky bar rather than at the exact pixel edge.
    const offset = (root.querySelector<HTMLElement>('[data-site-header]')?.offsetHeight ?? 64) + 24;
    const positions = sections.map((section) => ({
      id: section.id,
      top: section.getBoundingClientRect().top + window.scrollY,
    }));

    const activeId = selectActiveId(positions, window.scrollY, offset);
    for (const [id, link] of linkById) {
      if (id === activeId) {
        link.setAttribute('aria-current', 'true');
        keepLinkVisible(link);
      } else {
        link.removeAttribute('aria-current');
      }
    }
  });

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}
