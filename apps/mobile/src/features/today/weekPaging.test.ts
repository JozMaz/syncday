import { describe, expect, it } from 'vitest';
import { mondayAt, weekIndexOf, WEEKS_EACH_WAY } from './weekPaging';

const anchor = '2026-09-29';

describe('week paging', () => {
  it('puts the anchor week in the middle', () => {
    expect(weekIndexOf(anchor, '2026-09-28')).toBe(WEEKS_EACH_WAY);
    expect(weekIndexOf(anchor, '2026-10-04')).toBe(WEEKS_EACH_WAY);
  });

  it('counts whole weeks either side', () => {
    expect(weekIndexOf(anchor, '2026-10-05')).toBe(WEEKS_EACH_WAY + 1);
    expect(weekIndexOf(anchor, '2026-09-27')).toBe(WEEKS_EACH_WAY - 1);
  });

  it('maps a page back to its Monday', () => {
    expect(mondayAt(anchor, WEEKS_EACH_WAY)).toBe('2026-09-28');
    expect(mondayAt(anchor, WEEKS_EACH_WAY + 2)).toBe('2026-10-12');
    expect(mondayAt(anchor, weekIndexOf(anchor, '2027-01-01'))).toBe('2026-12-28');
  });
});
