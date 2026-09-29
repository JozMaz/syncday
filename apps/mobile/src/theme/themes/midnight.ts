import type { ThemeDef } from './types';

export const MIDNIGHT_THEME: ThemeDef = {
  id: 'midnight',
  name: 'Midnight',
  accent: { light: 'indigo', dark: 'blue' },
  neutrals: {
    light: {
      bg: '#EEF1F8',
      bgElevated: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceSunken: '#E2E7F2',
      separator: '#CDD4E4',
      text: '#0E1426',
      textSecondary: '#556079',
      textTertiary: '#8F98AE',
      scrim: 'rgba(8, 12, 30, 0.28)',
    },
    dark: {
      bg: '#070B16',
      bgElevated: '#141B2D',
      surface: '#0F1524',
      surfaceSunken: '#05080F',
      separator: '#232C43',
      text: '#EEF2FF',
      textSecondary: '#99A3BD',
      textTertiary: '#66708A',
      scrim: 'rgba(0, 0, 0, 0.55)',
    },
  },
};
