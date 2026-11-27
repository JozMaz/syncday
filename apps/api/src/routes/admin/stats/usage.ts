import { and, count, countDistinct, isNull } from 'drizzle-orm';
import type { Database } from '../../../db/client';
import { groupMembers, groups, habits, scheduleRules } from '../../../db/schema';
import { ofRealPeople } from './real';

export async function usage(db: Database) {
  const [[groupCount], [members], [habitStats], [eventStats]] = await Promise.all([
    db.select({ n: count() }).from(groups).where(and(isNull(groups.deletedAt), ofRealPeople(db, groups.ownerId))),
    db
      .select({ n: count() })
      .from(groupMembers)
      .where(and(isNull(groupMembers.deletedAt), ofRealPeople(db, groupMembers.userId))),
    db
      .select({ n: count(), people: countDistinct(habits.userId) })
      .from(habits)
      .where(and(isNull(habits.deletedAt), ofRealPeople(db, habits.userId))),
    db
      .select({ n: count(), people: countDistinct(scheduleRules.userId) })
      .from(scheduleRules)
      .where(and(isNull(scheduleRules.deletedAt), ofRealPeople(db, scheduleRules.userId))),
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
