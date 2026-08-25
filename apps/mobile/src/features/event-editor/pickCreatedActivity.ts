import type { Activity } from '@scheduler/core';

/**
 * The newest activity created after `handledAfter`, or null when there is none.
 *
 * Pulled out of the hook so the rule is testable: "New" pushes a separate
 * screen, so the created activity has to be recognised by its timestamp rather
 * than handed back as a return value.
 */
export function pickCreatedActivity(
  activities: readonly Activity[],
  handledAfter: string,
): Activity | null {
  let newest: Activity | null = null;

  for (const activity of activities) {
    if (activity.createdAt <= handledAfter) continue;
    if (!newest || activity.createdAt > newest.createdAt) newest = activity;
  }

  return newest;
}
