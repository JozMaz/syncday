import type { DaySegment } from '@scheduler/core';
import { describe, expect, it } from 'vitest';
import { dayViewLayout } from './dayViewLayout';

const segment = (key: string, startMinute: number, endMinute: number) =>
  ({ key, startMinute, endMinute }) as DaySegment;

describe('dayViewLayout', () => {
  const work = segment('work', 540, 1020);

  it('keeps the event in the first column and gives clashes the next', () => {
    const layout = dayViewLayout(work, [segment('lunch', 750, 795)]);
    expect(layout.columns).toBe(2);
    expect(layout.placed.map((item) => [item.segment.key, item.column])).toEqual([
      ['work', 0],
      ['lunch', 1],
    ]);
  });

  it('adds a column only when clashes run at the same time as each other', () => {
    const layout = dayViewLayout(work, [
      segment('review', 810, 855),
      segment('quarterly', 840, 930),
      segment('standup', 570, 585),
    ]);
    expect(layout.columns).toBe(3);
    const column = (key: string) => layout.placed.find((item) => item.segment.key === key)?.column;
    expect(column('standup')).toBe(1);
    expect(column('review')).toBe(1);
    expect(column('quarterly')).toBe(2);
  });

  it('rounds the axis out to whole hours and spaces the labels', () => {
    const layout = dayViewLayout(segment('a', 570, 600), [segment('b', 585, 650)]);
    expect(layout.axis).toEqual({ startMinute: 540, endMinute: 660 });
    expect(layout.hours).toEqual([540, 600, 660]);
    expect(dayViewLayout(work, []).hours).toEqual([540, 660, 780, 900, 1020]);
  });
});
