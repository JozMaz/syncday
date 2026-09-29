import type { ThemeDef } from './types';

export const FOREST_THEME: ThemeDef = {
  id: 'forest',
  name: 'Forest',
  accent: { light: 'green', dark: 'green' },
  neutrals: {
    light: {
      bg: '#EEF3EE',
      bgElevated: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceSunken: '#E1EAE2',
      separator: '#CBD8CD',
      text: '#0F1A12',
      textSecondary: '#55665A',
      textTertiary: '#8E9E92',
      scrim: 'rgba(10, 26, 16, 0.28)',
    },
    dark: {
      bg: '#08100B',
      bgElevated: '#142019',
      surface: '#0F1813',
      surfaceSunken: '#050A07',
      separator: '#223128',
      text: '#EAF4EC',
      textSecondary: '#98AB9D',
      textTertiary: '#66786B',
      scrim: 'rgba(0, 0, 0, 0.5)',
    },
  },
};
