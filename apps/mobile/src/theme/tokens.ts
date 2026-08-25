import type { ColorKey } from '@scheduler/core';
import type { TextStyle } from 'react-native';
import { rampFor, type Ramp, type Scheme } from './palette';

export interface NeutralColors {
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceSunken: string;
  separator: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  scrim: string;
}

const NEUTRAL: Record<Scheme, NeutralColors> = {
  light: {
    bg: '#F2F2F7',
    bgElevated: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceSunken: '#E9E9EF',
    separator: '#D8D8DE',
    text: '#12131A',
    textSecondary: '#61616B',
    textTertiary: '#9A9AA4',
    scrim: 'rgba(0, 0, 0, 0.28)',
  },
  dark: {
    bg: '#000000',
    bgElevated: '#1C1C1F',
    surface: '#141416',
    surfaceSunken: '#0B0B0D',
    separator: '#2C2C31',
    text: '#F5F5F7',
    textSecondary: '#9E9EA8',
    textTertiary: '#6A6A74',
    scrim: 'rgba(0, 0, 0, 0.5)',
  },
};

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

export function buildTheme(scheme: Scheme, accentKey: ColorKey): Theme {
  const accent = rampFor(accentKey, scheme);
  return {
    scheme,
    accentKey,
    color: {
      ...NEUTRAL[scheme],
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
