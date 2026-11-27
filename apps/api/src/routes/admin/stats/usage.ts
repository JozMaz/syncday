import { count, countDistinct, isNull } from 'drizzle-orm';
import type { Database } from '../../../db/client';
import { groupMembers, groups, habits, scheduleRules } from '../../../db/schema';

export async function usage(db: Database) {
  const [[groupCount], [members], [habitStats], [eventStats]] = await Promise.all([
    db.select({ n: count() }).from(groups).where(isNull(groups.deletedAt)),
    db.select({ n: count() }).from(groupMembers).where(isNull(groupMembers.deletedAt)),
    db.select({ n: count(), people: countDistinct(habits.userId) }).from(habits).where(isNull(habits.deletedAt)),
    db
      .select({ n: count(), people: countDistinct(scheduleRules.userId) })
      .from(scheduleRules)
      .where(isNull(scheduleRules.deletedAt)),
  ]);

  return {
    groups: groupCount?.n ?? 0,
    groupMembers: members?.n ?? 0,
    habits: habitStats?.n ?? 0,
    peopleWithHabits: habitStats?.people ?? 0,
    events: eventStats?.n ?? 0,
    peopleWithEvents: eventStats?.people ?? 0,
  };
}
