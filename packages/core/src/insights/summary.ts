import type { Id, Occurrence } from '../domain';

export interface ActivityTotal {
  activityId: Id;
  minutes: number;
  /** Share of all planned time in the range, 0..1. */
  share: number;
}

export interface RangeSummary {
  totals: ActivityTotal[];
  totalMinutes: number;
  busiestActivityId: Id | null;
}

/**
 * Minutes per activity across the given occurrences, largest first. Works on
 * occurrences rather than day segments so a block spanning midnight is counted
 * once at its full length instead of twice.
 */
export function summariseByActivity(occurrences: readonly Occurrence[]): RangeSummary {
  const byActivity = new Map<Id, number>();
  let totalMinutes = 0;

  for (const occurrence of occurrences) {
    if (occurrence.durationMin <= 0) continue;
    byActivity.set(
      occurrence.activityId,
      (byActivity.get(occurrence.activityId) ?? 0) + occurrence.durationMin,
    );
    totalMinutes += occurrence.durationMin;
  }

  const totals: ActivityTotal[] = [...byActivity.entries()]
    .map(([activityId, minutes]) => ({
      activityId,
      minutes,
      share: totalMinutes === 0 ? 0 : minutes / totalMinutes,
    }))
    .sort((a, b) => b.minutes - a.minutes || a.activityId.localeCompare(b.activityId));

  return { totals, totalMinutes, busiestActivityId: totals[0]?.activityId ?? null };
}

/** Average minutes per day, for comparing ranges of different lengths. */
export function dailyAverage(totalMinutes: number, days: number): number {
  return days <= 0 ? 0 : Math.round(totalMinutes / days);
}
