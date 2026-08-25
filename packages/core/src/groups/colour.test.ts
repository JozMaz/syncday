import { describe, expect, it } from 'vitest';
import { COLOR_KEYS } from '../domain/common';
import { defaultProfileColour, profileColour } from './types';

describe('defaultProfileColour', () => {
  it('always lands on a real colour', () => {
    for (const id of ['a', '01a03900-0000-7000-8000-000000000001', '', 'ěščřž']) {
      expect(COLOR_KEYS).toContain(defaultProfileColour(id));
    }
  });

  it('is the same every time, so it matches across devices', () => {
    const id = '01a03900-0000-7000-8000-000000000001';
    expect(defaultProfileColour(id)).toBe(defaultProfileColour(id));
  });

  it('separates ids that differ by one character', () => {
    expect(defaultProfileColour('user-1')).not.toBe(defaultProfileColour('user-2'));
  });

  it('spreads sequential ids across most of the palette', () => {
    // Ids are UUIDv7, so consecutive accounts share a long prefix.
    const base = '01a03900-0000-7000-8000-0000000000';
    const used = new Set(
      Array.from({ length: 40 }, (_, index) =>
        defaultProfileColour(`${base}${index.toString().padStart(2, '0')}`),
      ),
    );
    expect(used.size).toBeGreaterThan(COLOR_KEYS.length / 2);
  });
});

describe('profileColour', () => {
  it('prefers what they chose', () => {
    expect(profileColour({ id: 'anything', color: 'teal' })).toBe('teal');
  });

  it('falls back to the one they were given', () => {
    const id = 'user-1';
    expect(profileColour({ id, color: null })).toBe(defaultProfileColour(id));
  });
});
