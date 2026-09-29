import { assignLanes, type DaySegment, type Span } from '@scheduler/core';

export interface DayViewLayout {
  /** Whole hours around every block, so the grid starts and ends on a line. */
  axis: Span;
  /** The event itself takes the first column; clashes share the rest. */
  columns: number;
  placed: { segment: DaySegment; column: number }[];
  /** Hours to label, spaced so the grid stays readable. */
  hours: number[];
}

const MAX_LABELS = 7;

export function dayViewLayout(self: DaySegment, others: readonly DaySegment[]): DayViewLayout {
  const all = [self, ...others];
  const axis = {
    startMinute: Math.floor(Math.min(...all.map((s) => s.startMinute)) / 60) * 60,
    endMinute: Math.ceil(Math.max(...all.map((s) => s.endMinute)) / 60) * 60,
  };

  const lanes = assignLanes([...others].sort((a, b) => a.startMinute - b.startMinute));
  const otherColumns = Math.max(1, ...lanes.map((item) => item.lane + 1));

  const hoursSpanned = (axis.endMinute - axis.startMinute) / 60;
  const step = Math.max(1, Math.ceil(hoursSpanned / MAX_LABELS)) * 60;
  const hours: number[] = [];
  for (let minute = axis.startMinute; minute <= axis.endMinute; minute += step) hours.push(minute);

  return {
    axis,
    columns: 1 + otherColumns,
    placed: [
      { segment: self, column: 0 },
      ...lanes.map((item) => ({ segment: item.segment, column: 1 + item.lane })),
    ],
    hours,
  };
}
