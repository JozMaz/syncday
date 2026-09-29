import type { ThemeDef } from './types';

export const ROSE_THEME: ThemeDef = {
  id: 'rose',
  name: 'Rose',
  accent: { light: 'pink', dark: 'pink' },
  neutrals: {
    light: {
      bg: '#F8EFF2',
      bgElevated: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceSunken: '#EFE1E6',
      separator: '#E0CCD4',
      text: '#22121A',
      textSecondary: '#735A66',
      textTertiary: '#A8919C',
      scrim: 'rgba(34, 18, 26, 0.28)',
    },
    dark: {
      bg: '#12080C',
      bgElevated: '#22131A',
      surface: '#1A0E14',
      surfaceSunken: '#0C0508',
      separator: '#35202A',
      text: '#F8EAF0',
      textSecondary: '#B59AA6',
      textTertiary: '#806571',
      scrim: 'rgba(0, 0, 0, 0.5)',
    },
  },
};
