import { COLOR_KEYS } from '@scheduler/core';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './color/oklch';
import { rampFor } from './palette';
import { THEMES } from './themes';

const SURFACE = { light: '#FFFFFF', dark: '#141416' } as const;

/**
 * The Now card puts an activity's colour on a neutral card. If `base` and
 * `text` sit too close to that card, the whole thing reads as one wash — which
 * is exactly what tinting the card used to cause.
 */
describe('activity colours on a neutral card', () => {
  for (const scheme of ['light', 'dark'] as const) {
    it(`keeps every ${scheme} label readable`, () => {
      const weak = COLOR_KEYS.filter(
        (key) => contrastRatio(rampFor(key, scheme).text, SURFACE[scheme]) < 4.5,
      );
      expect(weak).toEqual([]);
    });

    it(`keeps every ${scheme} fill distinguishable from the card`, () => {
      const weak = COLOR_KEYS.filter(
        (key) => contrastRatio(rampFor(key, scheme).base, SURFACE[scheme]) < 1.6,
      );
      expect(weak).toEqual([]);
    });

    it(`keeps ${scheme} text darker than its own fill`, () => {
      const wrong = COLOR_KEYS.filter((key) => {
        const ramp = rampFor(key, scheme);
        return contrastRatio(ramp.text, ramp.soft) < contrastRatio(ramp.base, ramp.soft);
      });
      expect(wrong).toEqual([]);
    });
  }

  it('gives a readable foreground on every filled swatch', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const weak = COLOR_KEYS.filter(
        (key) => contrastRatio(rampFor(key, scheme).onBase, rampFor(key, scheme).base) < 3,
      );
      expect(weak).toEqual([]);
    }
  });
});

describe('every theme', () => {
  for (const theme of THEMES) {
    for (const scheme of ['light', 'dark'] as const) {
      const n = theme.neutrals[scheme];

      it(`${theme.name} ${scheme}: body text reads on every surface`, () => {
        for (const surface of [n.bg, n.surface, n.bgElevated]) {
          expect(contrastRatio(n.text, surface)).toBeGreaterThanOrEqual(7);
          expect(contrastRatio(n.textSecondary, surface)).toBeGreaterThanOrEqual(4.5);
        }
      });

      it(`${theme.name} ${scheme}: activity labels stay readable on its cards`, () => {
        const weak = COLOR_KEYS.filter((key) => contrastRatio(rampFor(key, scheme).text, n.surface) < 4.5);
        expect(weak).toEqual([]);
      });
    }
  }
});
