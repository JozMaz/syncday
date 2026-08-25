import { describe, expect, it } from 'vitest';
import { detailsScopeOf } from './rule';

describe('detailsScopeOf', () => {
  it('keeps a one-off event\'s details on the event', () => {
    expect(detailsScopeOf({ freq: 'none', detailScope: 'day' }, '2026-08-24')).toBeNull();
  });

  it('shares details across every repeat', () => {
    expect(detailsScopeOf({ freq: 'weekly', detailScope: 'series' }, '2026-08-24')).toBeNull();
  });

  it('scopes details to the day when the repeat asks for it', () => {
    expect(detailsScopeOf({ freq: 'weekly', detailScope: 'day' }, '2026-08-24')).toBe(
      '2026-08-24',
    );
  });
});
