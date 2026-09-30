import { markOf, type MarkIndex, type Occurrence } from '../domain';
import type { LocalDate } from '../time';
import { phaseOf, type Moment } from '../timeline';

export type HistoryState = 'done' | 'skipped' | 'missed';

export interface HistoryEntry {
  date: LocalDate;
  state: HistoryState;
}

export interface OccurrenceHistory {
  /** Oldest first, so it reads left to right like a timeline. */
  entries: HistoryEntry[];
  /** Done in a row, newest backwards; a skip is a decision, so it does not break it. */
  streak: number;
  /** Share done of those not skipped, or null with nothing to judge yet. */
  doneRate: number | null;
}

/**
 * An occurrence enters the history once it is marked or over. One still ahead
 * or running and unmarked has not had its chance yet, so it is not a miss.
 */
function stateOf(occurrence: Occurrence, marks: MarkIndex, now: Moment): HistoryState | null {
  const mark = markOf(marks, occurrence.ruleId, occurrence.date);
  if (mark) return mark;
  return phaseOf(occurrence, now).phase === 'ended' ? 'missed' : null;
}

export function occurrenceHistory(
  occurrences: readonly Occurrence[],
  marks: MarkIndex,
  now: Moment,
  limit = 12,
): OccurrenceHistory {
  const settled: HistoryEntry[] = [];
  for (const occurrence of occurrences) {
    const state = stateOf(occurrence, marks, now);
    if (state) settled.push({ date: occurrence.date, state });
  }
  const entries = settled.slice(-limit);

  let streak = 0;
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const { state } = entries[index]!;
    if (state === 'missed') break;
    if (state === 'done') streak += 1;
  }

  const judged = entries.filter((entry) => entry.state !== 'skipped');
  const done = judged.filter((entry) => entry.state === 'done').length;

  return {
    entries,
    streak,
    doneRate: judged.length > 0 ? done / judged.length : null,
  };
}
