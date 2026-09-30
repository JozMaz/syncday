import type { ColorKey } from '@scheduler/core';
import { contrastRatio, oklchToHex } from './color/oklch';

export type Scheme = 'light' | 'dark';

export interface Ramp {
  base: string;
  onBase: string;
  soft: string;
  border: string;
  text: string;
}

interface Hue {
  h: number;
  c: number;
}

/** Hue angles spread around the OKLCH wheel; chroma tuned per family. */
const HUES: Record<ColorKey, Hue> = {
  red: { h: 25, c: 0.17 },
  coral: { h: 38, c: 0.16 },
  orange: { h: 55, c: 0.16 },
  amber: { h: 80, c: 0.15 },
  lime: { h: 115, c: 0.15 },
  green: { h: 145, c: 0.15 },
  mint: { h: 168, c: 0.13 },
  teal: { h: 190, c: 0.12 },
  cyan: { h: 215, c: 0.13 },
  sky: { h: 236, c: 0.14 },
  blue: { h: 256, c: 0.16 },
  indigo: { h: 283, c: 0.16 },
  violet: { h: 297, c: 0.16 },
  purple: { h: 315, c: 0.15 },
  magenta: { h: 330, c: 0.16 },
  pink: { h: 350, c: 0.15 },
  rose: { h: 8, c: 0.14 },
  brown: { h: 58, c: 0.06 },
  sand: { h: 88, c: 0.05 },
  slate: { h: 240, c: 0.04 },
  graphite: { h: 260, c: 0.015 },
};

const ON_COLOR = { light: '#FFFFFF', dark: '#12131A' } as const;

/**
 * Enough for bold labels on a filled control (WCAG's large-text level). The
 * stricter pick of whichever reads best puts black on mid blues and greens,
 * where iOS itself keeps white; dark text is kept for the pale fills that
 * genuinely need it, such as amber and lime.
 */
const WHITE_ON_FILL_MIN = 3;

function onFill(base: string): string {
  return contrastRatio(base, ON_COLOR.light) >= WHITE_ON_FILL_MIN ? ON_COLOR.light : ON_COLOR.dark;
}

const RECIPES: Record<Scheme, (hue: Hue) => Omit<Ramp, 'onBase'>> = {
  light: ({ h, c }) => ({
    base: oklchToHex({ l: 0.63, c, h }),
    soft: oklchToHex({ l: 0.915, c: c * 0.42, h }),
    border: oklchToHex({ l: 0.82, c: c * 0.5, h }),
    text: oklchToHex({ l: 0.45, c: c * 0.95, h }),
  }),
  dark: ({ h, c }) => ({
    base: oklchToHex({ l: 0.66, c: c * 0.92, h }),
    soft: oklchToHex({ l: 0.32, c: c * 0.5, h }),
    border: oklchToHex({ l: 0.42, c: c * 0.55, h }),
    text: oklchToHex({ l: 0.82, c: c * 0.8, h }),
  }),
};

const cache = new Map<string, Ramp>();

export function rampFor(key: ColorKey, scheme: Scheme): Ramp {
  const cacheKey = `${key}:${scheme}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const partial = RECIPES[scheme](HUES[key]);
  const ramp: Ramp = { ...partial, onBase: onFill(partial.base) };
  cache.set(cacheKey, ramp);
  return ramp;
}
