import { describe, expect, it } from 'vitest';
import { pendingRows, planMerge, resolveIncoming, type SyncRow } from './merge';

const row = (id: string, updatedAt: string, deletedAt: string | null = null): SyncRow => ({
  id,
  updatedAt,
  deletedAt,
});

describe('resolveIncoming', () => {
  it('applies a row the client has never seen', () => {
    expect(resolveIncoming(undefined, row('a', '2026-08-24T10:00:00Z'))).toBe('apply');
  });

  it('applies a newer server row', () => {
    const local = row('a', '2026-08-24T10:00:00Z');
    expect(resolveIncoming(local, row('a', '2026-08-24T11:00:00Z'))).toBe('apply');
  });

  it('keeps a newer local edit', () => {
    const local = row('a', '2026-08-24T12:00:00Z');
    expect(resolveIncoming(local, row('a', '2026-08-24T11:00:00Z'))).toBe('skip');
  });

  it('treats an equal timestamp as no change', () => {
    const local = row('a', '2026-08-24T12:00:00Z');
    expect(resolveIncoming(local, row('a', '2026-08-24T12:00:00Z'))).toBe('skip');
  });

  it('replicates a tombstone like any other update', () => {
    const local = row('a', '2026-08-24T10:00:00Z');
    const incoming = row('a', '2026-08-24T11:00:00Z', '2026-08-24T11:00:00Z');
    expect(resolveIncoming(local, incoming)).toBe('apply');
  });

  it('does not resurrect a row deleted later on this device', () => {
    const local = row('a', '2026-08-24T13:00:00Z', '2026-08-24T13:00:00Z');
    expect(resolveIncoming(local, row('a', '2026-08-24T11:00:00Z'))).toBe('skip');
  });
});

describe('planMerge', () => {
  it('splits incoming rows by decision', () => {
    const local = [row('a', '2026-08-24T12:00:00Z'), row('b', '2026-08-24T09:00:00Z')];
    const incoming = [
      row('a', '2026-08-24T11:00:00Z'),
      row('b', '2026-08-24T10:00:00Z'),
      row('c', '2026-08-24T10:00:00Z'),
    ];

    const plan = planMerge(local, incoming);
    expect(plan.apply.map((r) => r.id)).toEqual(['b', 'c']);
    expect(plan.skipped.map((r) => r.id)).toEqual(['a']);
  });

  it('handles an empty pull', () => {
    expect(planMerge([row('a', '2026-08-24T12:00:00Z')], [])).toEqual({
      apply: [],
      skipped: [],
    });
  });
});

describe('pendingRows', () => {
  it('selects only rows the server has not seen', () => {
    const rows = [
      { id: 'a', syncStatus: 'pending' as const },
      { id: 'b', syncStatus: 'synced' as const },
      { id: 'c', syncStatus: 'pending' as const },
    ];
    expect(pendingRows(rows).map((r) => r.id)).toEqual(['a', 'c']);
  });
});
