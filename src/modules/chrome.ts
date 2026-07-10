/**
 * Small page-chrome behaviors: header border on scroll and the print button
 * for the questions card (shown only when JS is available to power it).
 */
import { rafThrottle } from '../utils/raf';

export function initHeaderState(root: Document = document): void {
  const header = root.querySelector<HTMLElement>('[data-site-header]');
  if (!header) return;

  const update = rafThrottle(() => {
    header.classList.toggle('is-scrolled', window.scrollY > 4);
  });

  window.addEventListener('scroll', update, { passive: true });
  update();
}

export function initPrintButton(root: Document = document): void {
  const button = root.querySelector<HTMLButtonElement>('[data-print-button]');
  if (!button) return;
  button.hidden = false;
  button.addEventListener('click', () => window.print());
}
