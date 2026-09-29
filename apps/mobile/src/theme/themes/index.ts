import type { ThemeId } from '@scheduler/core';
import { DEFAULT_THEME } from './default';
import { FOREST_THEME } from './forest';
import { MIDNIGHT_THEME } from './midnight';
import { PAPER_THEME } from './paper';
import { ROSE_THEME } from './rose';
import type { ThemeDef } from './types';

export const THEMES: readonly ThemeDef[] = [
  DEFAULT_THEME,
  MIDNIGHT_THEME,
  PAPER_THEME,
  FOREST_THEME,
  ROSE_THEME,
];

export function themeById(id: ThemeId): ThemeDef {
  return THEMES.find((theme) => theme.id === id) ?? DEFAULT_THEME;
}

export type { NeutralColors, ThemeDef } from './types';
