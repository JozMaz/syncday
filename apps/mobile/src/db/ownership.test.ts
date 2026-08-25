import { describe, expect, it } from 'vitest';
import { shouldWipeFor } from './ownership';

const ME = 'user-1';
const SOMEBODY_ELSE = 'user-2';

describe('shouldWipeFor', () => {
  it('keeps the schedule when the same account signs back in', () => {
    expect(shouldWipeFor(ME, true, ME)).toBe(false);
  });

  it('clears it when it belongs to somebody else', () => {
    expect(shouldWipeFor(SOMEBODY_ELSE, true, ME)).toBe(true);
  });

  it('leaves a fresh install alone', () => {
    expect(shouldWipeFor(null, false, ME)).toBe(false);
  });

  it('clears data whose owner is unknown', () => {
    // App storage and the database can be cleared separately: losing the record
    // while the rows survive would hand one account's schedule to another.
    expect(shouldWipeFor(null, true, ME)).toBe(true);
  });

  it('keeps nothing on a mismatch, even with an empty database', () => {
    expect(shouldWipeFor(SOMEBODY_ELSE, false, ME)).toBe(true);
  });
});
