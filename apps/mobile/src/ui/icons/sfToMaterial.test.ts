import { ACCOUNT_PROFILES, ACTIVITY_PRESETS, HABIT_PRESETS, WATER_PRESET } from '@scheduler/core';
import { describe, expect, it } from 'vitest';
import { ALL_SYMBOLS, DEFAULT_SYMBOL } from '@/features/activity-editor/symbols';
import { SF_TO_MATERIAL } from './sfToMaterial';

const unmapped = (symbols: readonly string[]) => symbols.filter((symbol) => !(symbol in SF_TO_MATERIAL));

describe('Android icon mapping', () => {
  it('covers the picker catalogue and its default', () => {
    expect(unmapped([...ALL_SYMBOLS, DEFAULT_SYMBOL])).toEqual([]);
  });

  it('covers every preset shipped in core', () => {
    const presets = [
      ...ACTIVITY_PRESETS.map((preset) => preset.symbol),
      ...HABIT_PRESETS.map((preset) => preset.symbol),
      WATER_PRESET.symbol,
      ...Object.values(ACCOUNT_PROFILES).map((profile) => profile.symbol),
    ];
    expect(unmapped(presets)).toEqual([]);
  });
});
