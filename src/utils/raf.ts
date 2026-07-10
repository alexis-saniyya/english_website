/**
 * Wrap a callback so repeated calls within one frame collapse into a single
 * requestAnimationFrame execution — the standard pattern for scroll handlers.
 */
export function rafThrottle(callback: () => void): () => void {
  let scheduled = false;
  return () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      callback();
    });
  };
}
