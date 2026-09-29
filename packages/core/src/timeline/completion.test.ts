import { beforeEach, describe, expect, it } from 'vitest';
import { makeSegment, resetIds } from '../testing/factories';
import { completionOf, isDayComplete } from './completion';

beforeEach(resetIds);

const marks = (entries: [string, 'done' | 'skipped'][]) => new Map(entries);

describe('completionOf', () => {
  it('counts done and missed occurrences', () => {
    const segments = [
      makeSegment({ ruleId: 'a', occurrenceDate: '2026-09-29' }),
      makeSegment({ ruleId: 'b', occurrenceDate: '2026-09-29' }),
      makeSegment({ ruleId: 'c', occurrenceDate: '2026-09-29' }),
    ];
    const result = completionOf(
      segments,
      marks([
        ['a:2026-09-29', 'done'],
        ['b:2026-09-29', 'skipped'],
      ]),
    );
    expect(result).toEqual({ total: 3, done: 1, missed: 1 });
    expect(isDayComplete(result)).toBe(false);
  });

  it('counts a block split across midnight once', () => {
    const segments = [
      makeSegment({ occurrenceKey: 'k', ruleId: 'a', occurrenceDate: '2026-09-28' }),
      makeSegment({ occurrenceKey: 'k', ruleId: 'a', occurrenceDate: '2026-09-28' }),
    ];
    expect(completionOf(segments, marks([['a:2026-09-28', 'done']])).total).toBe(1);
  });

  it('calls a day complete only when everything is settled and something got done', () => {
    expect(isDayComplete({ total: 2, done: 1, missed: 1 })).toBe(true);
    expect(isDayComplete({ total: 2, done: 0, missed: 2 })).toBe(false);
    expect(isDayComplete({ total: 0, done: 0, missed: 0 })).toBe(false);
  });
});
