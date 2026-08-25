import { beforeEach, describe, expect, it } from 'vitest';
import { makeSegment, makeSegments, resetIds } from '../testing/factories';
import { buildNowSnapshot, findCurrentSegment, findNextSegment, segmentProgress } from './current';

beforeEach(resetIds);

const at = (minute: number) => ({ date: '2026-08-24', minute });

describe('findCurrentSegment', () => {
  const day = makeSegments([[540, 750], [780, 810]]);

  it('finds the block containing the moment', () => {
    expect(findCurrentSegment(day, at(600))?.startMinute).toBe(540);
  });

  it('treats the end minute as already over', () => {
    expect(findCurrentSegment(day, at(750))).toBeNull();
  });

  it('returns null in a gap', () => {
    expect(findCurrentSegment(day, at(765))).toBeNull();
  });

  it('prefers the innermost block when two are nested', () => {
    const nested = [
      makeSegment({ startMinute: 540, endMinute: 750 }),
      makeSegment({ startMinute: 600, endMinute: 630 }),
    ];
    expect(findCurrentSegment(nested, at(610))?.startMinute).toBe(600);
  });

  it('resolves a block that started on the previous day', () => {
    const overnight = [makeSegment({ date: '2026-08-23', startMinute: 1320, endMinute: 1440 })];
    expect(findCurrentSegment(overnight, { date: '2026-08-24', minute: -60 })?.date).toBe(
      '2026-08-23',
    );
  });
});

describe('findNextSegment', () => {
  const day = makeSegments([[540, 750], [780, 810]]);

  it('picks the earliest block still ahead', () => {
    expect(findNextSegment(day, at(600))?.startMinute).toBe(780);
  });

  it('returns null once the day is done', () => {
    expect(findNextSegment(day, at(900))).toBeNull();
  });

  it('looks into the following day', () => {
    const tomorrow = [makeSegment({ date: '2026-08-25', startMinute: 420, endMinute: 480 })];
    expect(findNextSegment(tomorrow, at(1400))?.date).toBe('2026-08-25');
  });
});

describe('segmentProgress', () => {
  const segment = makeSegment({ startMinute: 540, endMinute: 600 });

  it('reports fractional completion', () => {
    expect(segmentProgress(segment, at(570))).toBeCloseTo(0.5);
  });

  it('clamps outside the block', () => {
    expect(segmentProgress(segment, at(300))).toBe(0);
    expect(segmentProgress(segment, at(900))).toBe(1);
  });
});

describe('buildNowSnapshot', () => {
  it('summarises what is happening and what comes next', () => {
    const day = makeSegments([[540, 750], [780, 810]]);
    const snapshot = buildNowSnapshot(day, at(708));

    expect(snapshot.current?.startMinute).toBe(540);
    expect(snapshot.next?.startMinute).toBe(780);
    expect(snapshot.remainingMin).toBe(42);
    expect(snapshot.untilNextMin).toBe(72);
    expect(snapshot.progress).toBeCloseTo(0.8);
  });

  it('degrades cleanly on an empty day', () => {
    expect(buildNowSnapshot([], at(600))).toEqual({
      current: null,
      next: null,
      progress: 0,
      remainingMin: 0,
      untilNextMin: null,
    });
  });
});
