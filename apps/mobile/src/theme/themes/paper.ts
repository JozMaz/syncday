import type { ThemeDef } from './types';

export const PAPER_THEME: ThemeDef = {
  id: 'paper',
  name: 'Paper',
  accent: { light: 'orange', dark: 'orange' },
  neutrals: {
    light: {
      bg: '#F6F1E7',
      bgElevated: '#FFFCF5',
      surface: '#FFFCF5',
      surfaceSunken: '#ECE5D6',
      separator: '#DDD3C0',
      text: '#221C12',
      textSecondary: '#6E6452',
      textTertiary: '#A39884',
      scrim: 'rgba(34, 28, 18, 0.28)',
    },
    dark: {
      bg: '#15120D',
      bgElevated: '#221E17',
      surface: '#1B1812',
      surfaceSunken: '#0F0D09',
      separator: '#332D23',
      text: '#F4EEE2',
      textSecondary: '#AFA591',
      textTertiary: '#7A715F',
      scrim: 'rgba(0, 0, 0, 0.5)',
    },
  },
};
