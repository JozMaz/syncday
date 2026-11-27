import { and, count, countDistinct, eq, gt, gte, inArray, isNotNull, isNull, lt, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../../db/client';
import { pushTokens, users } from '../../../db/schema';
import type { Range } from './range';
import { notTester, ofRealPeople } from './real';

const DAY_MS = 86_400_000;
const living = and(isNull(users.deletedAt), notTester);

const activePlan = and(
  living,
  inArray(users.plan, ['pro', 'team']),
  or(isNull(users.planExpiresAt), gt(users.planExpiresAt, sql`now()`)),
);

async function counted(db: Database, where: SQL | undefined) {
  const [row] = await db.select({ n: count() }).from(users).where(where);
  return row?.n ?? 0;
}

async function tally(db: Database, key: SQL<string | null>, where: SQL | undefined) {
  const rows = await db.select({ key, n: count() }).from(users).where(where).groupBy(key);
  return Object.fromEntries(rows.map((row) => [row.key ?? 'unknown', row.n])) as Record<string, number>;
}

const activeSince = (days: number) => and(living, gt(users.lastSeenAt, new Date(Date.now() - days * DAY_MS)));

const signInMethod = sql<string>`case when ${users.appleSub} is not null then 'apple' when ${users.googleSub} is not null then 'google' else 'email' end`;

export async function people(db: Database, range: Range) {
  const [total, onboarded, signups, previousSignups, day, week, month, accountTypes, signInMethods, platforms, testers] =
    await Promise.all([
      counted(db, living),
      counted(db, and(living, isNotNull(users.onboardedAt))),
      counted(db, and(notTester, gte(users.createdAt, range.start))),
      counted(db, and(notTester, gte(users.createdAt, range.previousStart), lt(users.createdAt, range.start))),
      counted(db, activeSince(1)),
      counted(db, activeSince(7)),
      counted(db, activeSince(30)),
      tally(db, sql<string | null>`${users.accountType}`, living),
      tally(db, signInMethod, living),
      db
        .select({ platform: pushTokens.platform, people: countDistinct(pushTokens.userId) })
        .from(pushTokens)
        .where(ofRealPeople(db, pushTokens.userId))
        .groupBy(pushTokens.platform),
      counted(db, and(isNull(users.deletedAt), eq(users.excludedFromStats, true))),
    ]);

  return {
    total,
    onboarded,
    signups: { current: signups, previous: previousSignups },
    active: { day, week, month },
    accountTypes,
    signInMethods,
    platforms: Object.fromEntries(platforms.map((row) => [row.platform, row.people])),
    testers,
  };
}

export async function plans(db: Database) {
  const rows = await db
    .select({ plan: users.plan, source: users.planSource, n: count() })
    .from(users)
    .where(activePlan)
    .groupBy(users.plan, users.planSource);

  type Row = (typeof rows)[number];
  const sumBy = (key: (row: Row) => string, of: Row[] = rows) =>
    of.reduce<Record<string, number>>((into, row) => ({ ...into, [key(row)]: (into[key(row)] ?? 0) + row.n }), {});

  return {
    total: rows.reduce((sum, row) => sum + row.n, 0),
    byPlan: sumBy((row) => row.plan),
    bySource: sumBy((row) => row.source ?? 'unknown'),
    paidByPlan: sumBy(
      (row) => row.plan,
      rows.filter((row) => row.source === 'store'),
    ),
  };
}
