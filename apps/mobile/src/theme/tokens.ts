import type { ColorKey, ThemeId } from '@scheduler/core';
import type { TextStyle } from 'react-native';
import { rampFor, type Ramp, type Scheme } from './palette';
import { themeById, type NeutralColors } from './themes';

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

export const TYPE = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  mono: { fontSize: 13, lineHeight: 16, fontWeight: '600' },
} satisfies Record<string, TextStyle>;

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
  };
  ramp: (key: ColorKey) => Ramp;
  spacing: typeof SPACING;
  radius: typeof RADIUS;
  type: typeof TYPE;
}

export function buildTheme(scheme: Scheme, accentKey: ColorKey, themeId: ThemeId = 'default'): Theme {
  const accent = rampFor(accentKey, scheme);
  return {
    scheme,
    accentKey,
    themeId,
    color: {
      ...themeById(themeId).neutrals[scheme],
      accent: accent.base,
      accentSoft: accent.soft,
      accentBorder: accent.border,
      accentText: accent.text,
      onAccent: accent.onBase,
      danger: rampFor('red', scheme).base,
    },
    ramp: (key) => rampFor(key, scheme),
    spacing: SPACING,
    radius: RADIUS,
    type: TYPE,
  };
}
