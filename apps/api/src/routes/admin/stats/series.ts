import { and, count, gte, isNull, lt, sql, sum, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Database } from '../../../db/client';
import { dailyActivity, focusSessions, groups, scheduleRules, users } from '../../../db/schema';
import type { Range } from './range';
import { notTester, ofRealPeople } from './real';

export interface DayPoint {
  day: string;
  signups: number;
  /** Accounts that exist at the end of the day, deleted ones left out. */
  total: number;
  active: number;
  events: number;
  focusMinutes: number;
  groups: number;
}

const utcDay = (column: AnyPgColumn): SQL<string> => sql<string>`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD')`;

const byDay = (rows: { day: string; n: unknown }[]) => new Map(rows.map((row) => [row.day, Number(row.n ?? 0)]));

export async function dailySeries(db: Database, range: Range): Promise<DayPoint[]> {
  const firstDay = range.dayList[0]!;
  const signupDay = utcDay(users.createdAt);
  const eventDay = utcDay(scheduleRules.createdAt);
  const groupDay = utcDay(groups.createdAt);

  const [signups, kept, [before], active, events, focus, newGroups] = await Promise.all([
    db
      .select({ day: signupDay, n: count() })
      .from(users)
      .where(and(notTester, gte(users.createdAt, range.start)))
      .groupBy(signupDay),
    db
      .select({ day: signupDay, n: count() })
      .from(users)
      .where(and(notTester, gte(users.createdAt, range.start), isNull(users.deletedAt)))
      .groupBy(signupDay),
    db
      .select({ n: count() })
      .from(users)
      .where(and(notTester, lt(users.createdAt, range.start), isNull(users.deletedAt))),
    db
      .select({ day: dailyActivity.day, n: dailyActivity.users })
      .from(dailyActivity)
      .where(gte(dailyActivity.day, firstDay)),
    db
      .select({ day: eventDay, n: count() })
      .from(scheduleRules)
      .where(and(ofRealPeople(db, scheduleRules.userId), gte(scheduleRules.createdAt, range.start)))
      .groupBy(eventDay),
    db
      .select({ day: focusSessions.date, n: sum(focusSessions.minutes) })
      .from(focusSessions)
      .where(and(ofRealPeople(db, focusSessions.userId), isNull(focusSessions.deletedAt), gte(focusSessions.date, firstDay)))
      .groupBy(focusSessions.date),
    db
      .select({ day: groupDay, n: count() })
      .from(groups)
      .where(and(ofRealPeople(db, groups.ownerId), gte(groups.createdAt, range.start)))
      .groupBy(groupDay),
  ]);

  const maps = {
    signups: byDay(signups),
    kept: byDay(kept),
    active: byDay(active),
    events: byDay(events),
    focus: byDay(focus),
    groups: byDay(newGroups),
  };

  let total = before?.n ?? 0;
  return range.dayList.map((day) => {
    total += maps.kept.get(day) ?? 0;
    return {
      day,
      signups: maps.signups.get(day) ?? 0,
      total,
      active: maps.active.get(day) ?? 0,
      events: maps.events.get(day) ?? 0,
      focusMinutes: maps.focus.get(day) ?? 0,
      groups: maps.groups.get(day) ?? 0,
    };
  });
}

export async function activitySince(db: Database): Promise<string | null> {
  const [row] = await db.select({ day: sql<string | null>`min(${dailyActivity.day})::text` }).from(dailyActivity);
  return row?.day ?? null;
}
