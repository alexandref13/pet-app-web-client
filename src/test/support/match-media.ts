import { act } from '@testing-library/react';

import { BREAKPOINTS } from '@/shared/theme/breakpoints';

// window.matchMedia de mentira (o jsdom não tem): largura e tema do aparelho com eventos "change" ao vivo.
// Entende (min-width: Npx), (max-width: Npx) — também "N.98px" — e (prefers-color-scheme: dark); `and` combina.
type Listener = (event: MediaQueryListEvent) => void;

type Entry = { query: string; listeners: Set<Listener> };

export type MatchMediaControl = {
  setWidth: (width: number) => void;
  setPrefersDark: (prefersDark: boolean) => void;
  restore: () => void;
};

function matches(query: string, width: number, prefersDark: boolean): boolean {
  return query.split(/\band\b/).every((part) => {
    const text = part.trim();
    const min = /\(min-width:\s*([\d.]+)px\)/.exec(text);
    if (min) return width >= Number(min[1]);
    const max = /\(max-width:\s*([\d.]+)px\)/.exec(text);
    if (max) return width <= Number(max[1]);
    const scheme = /\(prefers-color-scheme:\s*(dark|light)\)/.exec(text);
    if (scheme) return (scheme[1] === 'dark') === prefersDark;
    return false;
  });
}

export function installMatchMedia({
  width = BREAKPOINTS.lg,
  prefersDark = false,
}: { width?: number; prefersDark?: boolean } = {}): MatchMediaControl {
  const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  const state = { width, prefersDark };
  const entries = new Set<Entry>();

  function notify(previous: Map<Entry, boolean>): void {
    act(() => {
      for (const entry of entries) {
        const now = matches(entry.query, state.width, state.prefersDark);
        if (now === previous.get(entry)) continue;
        for (const listener of entry.listeners) listener({ matches: now, media: entry.query } as MediaQueryListEvent);
      }
    });
  }

  function change(update: () => void): void {
    const previous = new Map([...entries].map((entry) => [entry, matches(entry.query, state.width, state.prefersDark)]));
    update();
    notify(previous);
  }

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList => {
      const entry: Entry = { query, listeners: new Set() };
      entries.add(entry);
      return {
        get matches() {
          return matches(query, state.width, state.prefersDark);
        },
        media: query,
        addEventListener: (_type: string, listener: Listener) => entry.listeners.add(listener),
        removeEventListener: (_type: string, listener: Listener) => entry.listeners.delete(listener),
      } as unknown as MediaQueryList;
    },
  });

  return {
    setWidth: (next) => change(() => (state.width = next)),
    setPrefersDark: (next) => change(() => (state.prefersDark = next)),
    restore: () => {
      if (original) Object.defineProperty(window, 'matchMedia', original);
      else delete (window as { matchMedia?: unknown }).matchMedia;
    },
  };
}
