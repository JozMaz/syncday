import type { DaySegment } from '../domain';
import { findGaps, type Gap, type GapOptions } from './gaps';
import { assignLanes } from './lanes';

export type TimelineItem =
  | { type: 'segment'; key: string; startMinute: number; segment: DaySegment; lane: number; laneCount: number }
  | { type: 'gap'; key: string; startMinute: number; gap: Gap };

export function buildDayTimeline(
  segments: DaySegment[],
  options: GapOptions = {},
): TimelineItem[] {
  const items: TimelineItem[] = assignLanes(segments).map(({ segment, lane, laneCount }) => ({
    type: 'segment',
    key: segment.key,
    startMinute: segment.startMinute,
    segment,
    lane,
    laneCount,
  }));

  for (const gap of findGaps(segments, options)) {
    items.push({
      type: 'gap',
      key: `gap:${gap.startMinute}-${gap.endMinute}`,
      startMinute: gap.startMinute,
      gap,
    });
  }

  return items.sort((a, b) => a.startMinute - b.startMinute);
}
