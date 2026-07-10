/**
 * Reveal-on-scroll: elements marked [data-reveal] fade and rise in as they
 * enter the viewport. Siblings within the same parent stagger slightly.
 * CSS ignores the animation entirely under prefers-reduced-motion.
 */
export function initReveal(root: Document = document): void {
  const elements = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
  if (elements.length === 0) return;

  // Stagger index within each parent, so grids and lists cascade gently.
  const perParent = new Map<Element, number>();
  for (const element of elements) {
    const parent = element.parentElement ?? root.body;
    const index = perParent.get(parent) ?? 0;
    element.style.setProperty('--reveal-index', String(index));
    perParent.set(parent, index + 1);
  }

  if (!('IntersectionObserver' in window)) {
    for (const element of elements) element.classList.add('is-revealed');
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
  );

  for (const element of elements) observer.observe(element);
}
