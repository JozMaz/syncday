import type { Activity } from '@scheduler/core';
import { describe, expect, it } from 'vitest';
import { pickCreatedActivity } from './pickCreatedActivity';

const activity = (id: string, createdAt: string): Activity => ({
  id,
  name: id,
  symbol: 'star.fill',
  color: 'blue',
  defaultDurationMin: 60,
  sortOrder: 0,
  isArchived: false,
  groupId: null,
  authorId: null,
  createdAt,
  updatedAt: createdAt,
  deletedAt: null,
});

const OPENED = '2026-08-24T10:00:00.000Z';

describe('pickCreatedActivity', () => {
  it('ignores activities that already existed', () => {
    const existing = [activity('a', '2026-08-01T00:00:00.000Z'), activity('b', OPENED)];
    expect(pickCreatedActivity(existing, OPENED)).toBeNull();
  });

  it('finds one created after the editor opened', () => {
    const list = [activity('old', '2026-08-01T00:00:00.000Z'), activity('new', '2026-08-24T10:05:00.000Z')];
    expect(pickCreatedActivity(list, OPENED)?.id).toBe('new');
  });

  it('prefers the newest when several were created', () => {
    const list = [
      activity('first', '2026-08-24T10:01:00.000Z'),
      activity('second', '2026-08-24T10:02:00.000Z'),
    ];
    expect(pickCreatedActivity(list, OPENED)?.id).toBe('second');
  });

  it('stops repeating once the timestamp has been handled', () => {
    const list = [activity('new', '2026-08-24T10:05:00.000Z')];
    const first = pickCreatedActivity(list, OPENED);
    expect(first?.id).toBe('new');
    expect(pickCreatedActivity(list, first!.createdAt)).toBeNull();
  });

  it('handles an empty list', () => {
    expect(pickCreatedActivity([], OPENED)).toBeNull();
  });
});
