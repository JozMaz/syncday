import { and, count, countDistinct, eq, gt, gte, isNull, or, sql, sum, inArray } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { focusSessions, groups, habits, pushTokens, users } from '../../db/schema';
import type { Env } from '../../lib/env';
import { revenueOverview } from './revenue';

const DAY_MS = 86_400_000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

const activePro = and(
  inArray(users.plan, ['pro', 'team']),
  or(isNull(users.planExpiresAt), gt(users.planExpiresAt, sql`now()`)),
);

async function activeSince(db: Database, days: number) {
  const [row] = await db.select({ n: count() }).from(users).where(gt(users.lastSeenAt, daysAgo(days)));
  return row?.n ?? 0;
}

async function signupsByDay(db: Database, days: number) {
  const day = sql<string>`to_char(date_trunc('day', ${users.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`;
  const rows = await db
    .select({ day, n: count() })
    .from(users)
    .where(gt(users.createdAt, daysAgo(days)))
    .groupBy(day)
    .orderBy(day);
  return rows.map((row) => ({ day: row.day, count: row.n }));
}

async function tally<K extends string>(
  db: Database,
  key: ReturnType<typeof sql<K | null>>,
  where?: ReturnType<typeof and>,
) {
  const rows = await db.select({ key, n: count() }).from(users).where(where).groupBy(key);
  return Object.fromEntries(rows.map((row) => [row.key ?? 'unknown', row.n])) as Record<string, number>;
}

export async function loadStats(db: Database, env: Env) {
  const [[total], [pro], [groupCount], [habitStats], [focus], platforms] = await Promise.all([
    db.select({ n: count() }).from(users).where(isNull(users.deletedAt)),
    db.select({ n: count() }).from(users).where(activePro),
    db.select({ n: count() }).from(groups).where(isNull(groups.deletedAt)),
    db
      .select({ n: count(), people: countDistinct(habits.userId) })
      .from(habits)
      .where(isNull(habits.deletedAt)),
    db
      .select({ minutes: sum(focusSessions.minutes) })
      .from(focusSessions)
      .where(
        and(
          isNull(focusSessions.deletedAt),
          gte(focusSessions.date, daysAgo(30).toISOString().slice(0, 10)),
        ),
      ),
    db
      .select({ platform: pushTokens.platform, people: countDistinct(pushTokens.userId) })
      .from(pushTokens)
      .groupBy(pushTokens.platform),
  ]);

  const [dau, wau, mau, signups, proBySource, accountTypes, signInMethods, revenue] =
    await Promise.all([
      activeSince(db, 1),
      activeSince(db, 7),
      activeSince(db, 30),
      signupsByDay(db, 30),
      tally(db, sql<string | null>`${users.planSource}`, activePro),
      tally(db, sql<string | null>`${users.accountType}`),
      tally(
        db,
        sql<string>`case when ${users.appleSub} is not null then 'apple' when ${users.googleSub} is not null then 'google' else 'email' end`,
      ),
      revenueOverview(env),
    ]);

  return {
    users: {
      total: total?.n ?? 0,
      newLast30Days: signups.reduce((sumOf, day) => sumOf + day.count, 0),
      active: { day: dau, week: wau, month: mau },
      signups,
      accountTypes,
      signInMethods,
      platforms: Object.fromEntries(platforms.map((row) => [row.platform, row.people])),
    },
    pro: { total: pro?.n ?? 0, bySource: proBySource },
    usage: {
      groups: groupCount?.n ?? 0,
      habits: habitStats?.n ?? 0,
      peopleWithHabits: habitStats?.people ?? 0,
      focusMinutesLast30Days: Number(focus?.minutes ?? 0),
    },
    revenue,
  };
}
