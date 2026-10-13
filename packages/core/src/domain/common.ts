export type Id = string;

export interface SyncMeta {
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** Ordered around the hue wheel so the picker reads as a spectrum. */
export const COLOR_KEYS = [
  'red',
  'coral',
  'orange',
  'amber',
  'lime',
  'green',
  'mint',
  'teal',
  'cyan',
  'sky',
  'blue',
  'indigo',
  'violet',
  'purple',
  'magenta',
  'pink',
  'rose',
  'brown',
  'sand',
  'slate',
  'graphite',
] as const;

export type ColorKey = (typeof COLOR_KEYS)[number];

/**
 * The app's own accent. Deliberately a short list: this tints the whole
 * interface, where too much choice reads as noise. Activities draw from the
 * full set instead.
 */
export const ACCENT_KEYS = [
  'blue',
  'indigo',
  'purple',
  'pink',
  'red',
  'orange',
  'green',
] as const satisfies readonly ColorKey[];

export type AccentKey = (typeof ACCENT_KEYS)[number];

export const THEME_MODES = ['system', 'light', 'dark'] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

/** Full-app looks beyond the accent. `default` is the free one. */
export const THEME_IDS = ['default', 'midnight', 'paper', 'forest', 'rose'] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const PRIORITIES = ['none', 'high'] as const;

export type Priority = (typeof PRIORITIES)[number];

export const PLANS = ['free', 'pro', 'team'] as const;

/** Team is Pro with room for big groups, so everything Pro unlocks it unlocks too. */
export type Plan = (typeof PLANS)[number];
