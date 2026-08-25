import { describe, expect, it } from 'vitest';
import { newId, timestampOf } from './id';

describe('newId', () => {
  it('produces a well-formed v7 uuid', () => {
    expect(newId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('encodes the creation time', () => {
    const now = 1_756_000_000_000;
    expect(timestampOf(newId(now))).toBe(now);
  });

  it('sorts lexicographically by creation time', () => {
    const early = newId(1_756_000_000_000);
    const late = newId(1_756_000_001_000);
    expect([late, early].sort()).toEqual([early, late]);
  });

  it('does not collide across a burst', () => {
    const ids = new Set(Array.from({ length: 5000 }, () => newId()));
    expect(ids.size).toBe(5000);
  });
});
