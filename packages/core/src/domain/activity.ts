import type { ColorKey, Id, SyncMeta } from './common';
import type { DurationMinutes } from '../time';

export interface Activity extends SyncMeta {
  id: Id;
  name: string;
  symbol: string;
  color: ColorKey;
  defaultDurationMin: DurationMinutes;
  sortOrder: number;
  isArchived: boolean;
  /** Null for a personal activity; set when the activity belongs to a group. */
  groupId: Id | null;
  authorId: Id | null;
}

export interface ActivityPreset {
  name: string;
  symbol: string;
  color: ColorKey;
  defaultDurationMin: DurationMinutes;
}

export const ACTIVITY_PRESETS: readonly ActivityPreset[] = [
  { name: 'Sleep', symbol: 'moon.fill', color: 'indigo', defaultDurationMin: 480 },
  { name: 'Work', symbol: 'laptopcomputer', color: 'blue', defaultDurationMin: 480 },
  { name: 'Meeting', symbol: 'person.2.fill', color: 'purple', defaultDurationMin: 30 },
  { name: 'Lunch', symbol: 'fork.knife', color: 'amber', defaultDurationMin: 45 },
  { name: 'Breakfast', symbol: 'cup.and.saucer.fill', color: 'orange', defaultDurationMin: 30 },
  { name: 'Dinner', symbol: 'takeoutbag.and.cup.and.straw.fill', color: 'brown', defaultDurationMin: 60 },
  { name: 'Drive', symbol: 'car.fill', color: 'cyan', defaultDurationMin: 30 },
  { name: 'Gym', symbol: 'figure.strengthtraining.traditional', color: 'red', defaultDurationMin: 90 },
  { name: 'Run', symbol: 'figure.run', color: 'green', defaultDurationMin: 45 },
  { name: 'Study', symbol: 'book.fill', color: 'teal', defaultDurationMin: 60 },
  { name: 'Focus', symbol: 'brain.head.profile', color: 'pink', defaultDurationMin: 90 },
  { name: 'Break', symbol: 'pause.circle.fill', color: 'graphite', defaultDurationMin: 15 },
];

/**
 * Two activities look the same to a person when the name, icon and colour
 * match. Used to avoid a group ending up with five copies of "Gym" because
 * five members each shared one.
 */
export function sameActivityLook(
  a: Pick<Activity, 'name' | 'symbol' | 'color'>,
  b: Pick<Activity, 'name' | 'symbol' | 'color'>,
): boolean {
  return (
    a.name.trim().toLowerCase() === b.name.trim().toLowerCase() &&
    a.symbol === b.symbol &&
    a.color === b.color
  );
}

const normaliseName = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

/**
 * Another activity in the same library already going by this name. Names are
 * how people tell activities apart, so two called "Work" side by side is only
 * ever a mistake; case and stray spaces do not make them different.
 */
export function findActivityNamed(
  candidates: readonly Activity[],
  name: string,
  groupId: Id | null,
  exceptId?: Id,
): Activity | undefined {
  const wanted = normaliseName(name);
  if (!wanted) return undefined;
  return candidates.find(
    (candidate) =>
      candidate.id !== exceptId &&
      !candidate.deletedAt &&
      (candidate.groupId ?? null) === groupId &&
      normaliseName(candidate.name) === wanted,
  );
}

export function findEquivalentActivity(
  candidates: readonly Activity[],
  template: Pick<Activity, 'name' | 'symbol' | 'color'>,
): Activity | undefined {
  return candidates.find((candidate) => sameActivityLook(candidate, template));
}

/**
 * What the picker shows while composing a group event: the group's own
 * activities, plus the personal ones that have no counterpart there yet. A
 * personal pick is copied into the group on save, so both lead to the same
 * tile the next time round.
 */
export function mergeActivityChoices(
  groupActivities: readonly Activity[],
  personalActivities: readonly Activity[],
): Activity[] {
  const extras = personalActivities.filter(
    (activity) => !findEquivalentActivity(groupActivities, activity),
  );
  return [...groupActivities, ...extras];
}
