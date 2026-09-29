import { MINUTES_PER_DAY, type Minutes } from '../time';

export interface Gap {
  startMinute: Minutes;
  endMinute: Minutes;
}

/** Anything with a start and an end, a day segment included. */
export type Span = Gap;

export function mergeCoverage(segments: readonly Span[]): Gap[] {
  const merged: Gap[] = [];
  for (const segment of segments) {
    const last = merged[merged.length - 1];
    if (last && segment.startMinute <= last.endMinute) {
      last.endMinute = Math.max(last.endMinute, segment.endMinute);
    } else {
      merged.push({ startMinute: segment.startMinute, endMinute: segment.endMinute });
    }
  }
  return merged;
}

export interface GapOptions {
  minMinutes?: number;
  includeEdges?: boolean;
}

export function findGaps(segments: readonly Span[], options: GapOptions = {}): Gap[] {
  const { minMinutes = 10, includeEdges = false } = options;
  const covered = mergeCoverage(segments);
  const gaps: Gap[] = [];

  if (includeEdges && covered.length > 0 && covered[0]!.startMinute > 0) {
    gaps.push({ startMinute: 0, endMinute: covered[0]!.startMinute });
  }

  for (let i = 0; i < covered.length - 1; i += 1) {
    gaps.push({ startMinute: covered[i]!.endMinute, endMinute: covered[i + 1]!.startMinute });
  }

  const last = covered[covered.length - 1];
  if (includeEdges && last && last.endMinute < MINUTES_PER_DAY) {
    gaps.push({ startMinute: last.endMinute, endMinute: MINUTES_PER_DAY });
  }

  return gaps.filter((gap) => gap.endMinute - gap.startMinute >= minMinutes);
}
