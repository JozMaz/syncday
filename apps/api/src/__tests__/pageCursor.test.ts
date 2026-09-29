import { describe, expect, it } from 'vitest';
import { cutPage } from '../lib/pageCursor';

const at = (...ms: number[]) => ms.map((t, i) => ({ id: i, updatedAt: new Date(t) }));

describe('cutPage', () => {
  it('passes a short table through with no cursor', () => {
    const rows = at(1, 2, 3);
    expect(cutPage(rows, 3)).toEqual({ rows, resumeAfter: null });
  });

  it('resumes after the last row when the boundary is clean', () => {
    const { rows, resumeAfter } = cutPage(at(1, 2, 3, 4), 3);
    expect(rows.map((r) => r.id)).toEqual([0, 1, 2]);
    expect(resumeAfter?.getTime()).toBe(3);
  });

  it('drops rows that share the timestamp of the first row left out', () => {
    const { rows, resumeAfter } = cutPage(at(1, 2, 3, 3), 3);
    expect(rows.map((r) => r.id)).toEqual([0, 1]);
    expect(resumeAfter?.getTime()).toBe(2);
  });

  it('keeps a page that is all one timestamp rather than stalling', () => {
    const { rows, resumeAfter } = cutPage(at(5, 5, 5, 5), 3);
    expect(rows).toHaveLength(3);
    expect(resumeAfter?.getTime()).toBe(5);
  });
});
