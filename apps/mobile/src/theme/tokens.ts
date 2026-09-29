import type { ColorKey, ThemeId } from '@scheduler/core';
import { withAlpha } from './color/oklch';
import { rampFor, type Ramp, type Scheme } from './palette';
import { themeById, type NeutralColors } from './themes';
import { TYPE } from './typography';

export { TYPE };

export type { NeutralColors };

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
  pill: 999,
} as const;

export type TypeVariant = keyof typeof TYPE;

export interface Theme {
  scheme: Scheme;
  accentKey: ColorKey;
  themeId: ThemeId;
  color: NeutralColors & {
    accent: string;
    accentSoft: string;
    accentBorder: string;
    accentText: string;
    onAccent: string;
    danger: string;
    /** Touch feedback on Android, drawn over whatever the row sits on. */
    ripple: string;
  };
  ramp: (key: ColorKey) => Ramp;
  spacing: typeof SPACING;
  radius: typeof RADIUS;
  type: typeof TYPE;
}

export function buildTheme(scheme: Scheme, accentKey: ColorKey, themeId: ThemeId = 'default'): Theme {
  const accent = rampFor(accentKey, scheme);
  const neutrals = themeById(themeId).neutrals[scheme];
  return {
    scheme,
    accentKey,
    themeId,
    color: {
      ...neutrals,
      accent: accent.base,
      accentSoft: accent.soft,
      accentBorder: accent.border,
      accentText: accent.text,
      onAccent: accent.onBase,
      danger: rampFor('red', scheme).base,
      ripple: withAlpha(neutrals.text, scheme === 'dark' ? 0.14 : 0.08),
    },
    ramp: (key) => rampFor(key, scheme),
    spacing: SPACING,
    radius: RADIUS,
    type: TYPE,
  };
}
