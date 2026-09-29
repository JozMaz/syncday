import { describe, expect, it } from 'vitest';
import {
  PREMIUM_FEATURES,
  effectiveAccent,
  effectiveThemeId,
  isAccentLocked,
  isFeatureAllowed,
} from './index';

const settings = { accentLight: 'green', accentDark: 'pink' } as const;

describe('effectiveAccent', () => {
  it('keeps the chosen accent for pro', () => {
    expect(effectiveAccent(settings, 'light', 'pro')).toBe('green');
    expect(effectiveAccent(settings, 'dark', 'pro')).toBe('pink');
  });

  it('falls back to the free default without touching the stored choice', () => {
    expect(effectiveAccent(settings, 'light', 'free')).toBe('blue');
    expect(effectiveAccent(settings, 'dark', 'free')).toBe('indigo');
  });
});

describe('isAccentLocked', () => {
  it('leaves only the default open on free', () => {
    expect(isAccentLocked('blue', 'light', 'free')).toBe(false);
    expect(isAccentLocked('green', 'light', 'free')).toBe(true);
    expect(isAccentLocked('blue', 'dark', 'free')).toBe(true);
    expect(isAccentLocked('green', 'light', 'pro')).toBe(false);
  });
});

describe('isFeatureAllowed', () => {
  it('opens every feature for pro and none for free', () => {
    for (const feature of PREMIUM_FEATURES) {
      expect(isFeatureAllowed('pro', feature)).toBe(true);
      expect(isFeatureAllowed('free', feature)).toBe(false);
    }
  });
});

describe('effectiveThemeId', () => {
  it('keeps a chosen theme only on pro', () => {
    expect(effectiveThemeId('paper', 'pro')).toBe('paper');
    expect(effectiveThemeId('paper', 'free')).toBe('default');
  });
});
