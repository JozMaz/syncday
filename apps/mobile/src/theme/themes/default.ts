import type { ThemeDef } from './types';

export const DEFAULT_THEME: ThemeDef = {
  id: 'default',
  name: 'Classic',
  accent: { light: 'blue', dark: 'indigo' },
  neutrals: {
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
  },
};
