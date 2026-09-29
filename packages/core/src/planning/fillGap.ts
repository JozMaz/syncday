import type { Activity, Id, Occurrence } from '../domain';
import type { Gap } from '../timeline';
import type { Minutes } from '../time';

export interface GapSuggestion {
  activityId: Id;
  startMinute: Minutes;
  durationMin: number;
  /** How often this was done around this time of day in the history window. */
  timesAround: number;
}

/** Within this many minutes of the gap's start counts as "around this time". */
const NEAR_MIN = 90;
const MIN_SLOT = 15;

/**
 * What to do with a free stretch, from what the person usually does at this
 * time of day. A suggestion never runs past the gap; an activity longer than
 * the gap is offered at the gap's length.
 */
export function suggestForGap(
  gap: Gap,
  activities: readonly Activity[],
  history: readonly Occurrence[],
  limit = 3,
): GapSuggestion[] {
  const length = gap.endMinute - gap.startMinute;
  if (length < MIN_SLOT) return [];

  const near = new Map<Id, number>();
  for (const occurrence of history) {
    if (Math.abs(occurrence.startMinute - gap.startMinute) > NEAR_MIN) continue;
    near.set(occurrence.activityId, (near.get(occurrence.activityId) ?? 0) + 1);
  }

  return activities
    .filter((activity) => !activity.isArchived && !activity.deletedAt)
    .map((activity) => ({
      activityId: activity.id,
      startMinute: gap.startMinute,
      durationMin: Math.min(activity.defaultDurationMin, length),
      timesAround: near.get(activity.id) ?? 0,
      sortOrder: activity.sortOrder,
    }))
    .sort((a, b) => b.timesAround - a.timesAround || a.sortOrder - b.sortOrder)
    .slice(0, limit)
    .map(({ sortOrder: _sortOrder, ...suggestion }) => suggestion);
}
