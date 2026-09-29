import type { AccentKey, ThemeId } from '@scheduler/core';
import type { Scheme } from '../palette';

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

export interface ThemeDef {
  id: ThemeId;
  name: string;
  neutrals: Record<Scheme, NeutralColors>;
  /** Applied when the theme is picked; the accent can still be changed after. */
  accent: Record<Scheme, AccentKey>;
}
