// Browser APIs the app relies on that jsdom doesn't provide. Minimal, inert stand-ins: tests that
// care about their behaviour stub them themselves.

if (typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

class InertObserver {
  observe(): void {
    // nothing to watch in jsdom
  }
  unobserve(): void {
    // nothing to watch in jsdom
  }
  disconnect(): void {
    // nothing to watch in jsdom
  }
  takeRecords(): [] {
    return [];
  }
}

if (typeof globalThis.IntersectionObserver !== "function") {
  globalThis.IntersectionObserver = InertObserver as unknown as typeof IntersectionObserver;
}
if (typeof globalThis.ResizeObserver !== "function") {
  globalThis.ResizeObserver = InertObserver;
}
