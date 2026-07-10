const QUERY = '(prefers-reduced-motion: reduce)';

/** Whether the user currently prefers reduced motion. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia(QUERY).matches;
}

/**
 * Subscribe to changes in the reduced-motion preference.
 * Returns an unsubscribe function.
 */
export function onMotionPreferenceChange(callback: (reduced: boolean) => void): () => void {
  const media = window.matchMedia(QUERY);
  const handler = (event: MediaQueryListEvent) => callback(event.matches);
  media.addEventListener('change', handler);
  return () => media.removeEventListener('change', handler);
}
