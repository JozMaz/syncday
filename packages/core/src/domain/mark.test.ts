import { describe, expect, it } from 'vitest';
import type { OccurrenceMark } from './mark';
import { indexMarks, markOf } from './mark';

const mark = (overrides: Partial<OccurrenceMark>): OccurrenceMark => ({
  id: 'mark-1',
  ruleId: 'rule-1',
  occurrenceDate: '2026-09-29',
  outcome: 'done',
  createdAt: '',
  updatedAt: '',
  deletedAt: null,
  ...overrides,
});

describe('indexMarks', () => {
  it('finds the outcome for an occurrence', () => {
    const index = indexMarks([mark({}), mark({ ruleId: 'rule-2', outcome: 'skipped' })]);
    expect(markOf(index, 'rule-1', '2026-09-29')).toBe('done');
    expect(markOf(index, 'rule-2', '2026-09-29')).toBe('skipped');
    expect(markOf(index, 'rule-1', '2026-09-30')).toBeNull();
  });

  it('lets the newer of two marks on one occurrence win', () => {
    const index = indexMarks([
      mark({ id: 'a', outcome: 'done', updatedAt: '2026-09-29T09:00:00Z' }),
      mark({ id: 'b', outcome: 'skipped', updatedAt: '2026-09-29T10:00:00Z' }),
    ]);
    expect(markOf(index, 'rule-1', '2026-09-29')).toBe('skipped');
  });

  it('ignores tombstoned marks', () => {
    const index = indexMarks([mark({ deletedAt: '2026-09-29T10:00:00Z' })]);
    expect(markOf(index, 'rule-1', '2026-09-29')).toBeNull();
  });
});
