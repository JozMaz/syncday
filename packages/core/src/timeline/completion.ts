import { markOf, type DaySegment, type MarkIndex } from '../domain';

export interface Completion {
  total: number;
  done: number;
  missed: number;
}

/** Counts occurrences, not segments: a block past midnight is still one event. */
export function completionOf(segments: readonly DaySegment[], marks: MarkIndex): Completion {
  const seen = new Set<string>();
  const out: Completion = { total: 0, done: 0, missed: 0 };

  for (const segment of segments) {
    if (seen.has(segment.occurrenceKey)) continue;
    seen.add(segment.occurrenceKey);

    out.total += 1;
    const mark = markOf(marks, segment.ruleId, segment.occurrenceDate);
    if (mark === 'done') out.done += 1;
    else if (mark === 'skipped') out.missed += 1;
  }

  return out;
}

export function isDayComplete({ total, done, missed }: Completion): boolean {
  return total > 0 && done > 0 && done + missed === total;
}
