/**
 * Browser API stand-ins for jsdom, which lacks matchMedia, IntersectionObserver,
 * layout, and animation frames. Each stub is explicit and per-test.
 */

export function stubMatchMedia(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

/** Make requestAnimationFrame synchronous so scroll handlers run inline. */
export function stubImmediateRaf(): void {
  window.requestAnimationFrame = (callback: FrameRequestCallback): number => {
    callback(0);
    return 0;
  };
}

export class IntersectionObserverStub {
  static instances: IntersectionObserverStub[] = [];
  readonly observed = new Set<Element>();

  constructor(private readonly callback: IntersectionObserverCallback) {
    IntersectionObserverStub.instances.push(this);
  }

  observe(element: Element): void {
    this.observed.add(element);
  }

  unobserve(element: Element): void {
    this.observed.delete(element);
  }

  disconnect(): void {
    this.observed.clear();
  }

  /** Simulate the given elements entering the viewport. */
  intersect(elements: Element[]): void {
    const entries = elements.map(
      (target) => ({ target, isIntersecting: true }) as IntersectionObserverEntry,
    );
    this.callback(entries, this as unknown as IntersectionObserver);
  }
}

export function stubIntersectionObserver(): void {
  IntersectionObserverStub.instances = [];
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: IntersectionObserverStub,
  });
}

export function setScrollY(value: number): void {
  Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value });
}

interface RectSpec {
  top: number;
  height: number;
}

/** Override an element's rect; pass a function for scroll-dependent geometry. */
export function mockRect(element: Element, rect: RectSpec | (() => RectSpec)): void {
  element.getBoundingClientRect = (): DOMRect => {
    const { top, height } = typeof rect === 'function' ? rect() : rect;
    return {
      top,
      height,
      bottom: top + height,
      left: 0,
      right: 0,
      width: 0,
      x: 0,
      y: top,
      toJSON: () => ({}),
    } as DOMRect;
  };
}
