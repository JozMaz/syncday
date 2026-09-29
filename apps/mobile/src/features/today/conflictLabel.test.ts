import { describe, expect, it } from 'vitest';
import { conflictLabel } from './conflictLabel';

describe('conflictLabel', () => {
  it('names the group of a clash from elsewhere', () => {
    expect(conflictLabel({ title: 'Standup', group: 'ACME' }, 0)).toEqual({
      key: 'today.overlapsWithIn',
      params: { title: 'Standup', group: 'ACME' },
    });
  });

  it('keeps a personal clash short', () => {
    expect(conflictLabel({ title: 'Gym', group: null }, 0).key).toBe('today.overlapsWith');
  });

  it('counts the rest when there are several', () => {
    expect(conflictLabel({ title: 'Gym', group: null }, 2)).toEqual({
      key: 'today.overlapsMore',
      params: { title: 'Gym', count: 2 },
    });
  });
});
