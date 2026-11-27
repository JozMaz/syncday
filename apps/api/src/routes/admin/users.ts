import { isPro } from '@syncday/core';
import { and, count, desc, eq, ilike, isNull, lt, or, sql, sum, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import {
  adminAudit,
  focusSessions,
  groupMembers,
  groups,
  habits,
  pushTokens,
  scheduleRules,
  users,
  type UserRow,
} from '../../db/schema';
import { effectivePlan } from '../../lib/planSync';
import { promoHistory } from './history';

export const USERS_PAGE = 50;

export const MAX_SEARCH_LENGTH = 100;

/** A typed `%` or `_` is looked for as itself, not as a wildcard. */
const likeEscape = (term: string) => term.replace(/[\\%_]/g, (char) => `\\${char}`);

const signInMethod = (user: UserRow) =>
  user.appleSub ? 'apple' : user.googleSub ? 'google' : 'email';

/** What the admin may see of a person: who they are and how they use the app, never what they planned. */
export function toAdminUser(user: UserRow, groupCount: number) {
  const plan = effectivePlan(user);
  return {
    id: user.id,
    email: user.email,
    name: [user.firstName, user.lastName].filter(Boolean).join(' ') || null,
    signInMethod: signInMethod(user),
    accountType: user.accountType,
    plan,
    planSource: isPro(plan) ? user.planSource : null,
    planExpiresAt: isPro(plan) ? user.planExpiresAt : null,
    role: user.role,
    groups: groupCount,
    createdAt: user.createdAt,
    lastSeenAt: user.lastSeenAt,
    countedInStats: !user.excludedFromStats,
  };
}

const groupCountOf = sql<number>`(
  select count(*)::int from ${groupMembers}
  where ${groupMembers.userId} = ${users.id} and ${groupMembers.deletedAt} is null
)`;

/** A cursor is the last row's creation time and id, so equal timestamps never skip a person. */
function parseCursor(cursor: string | undefined): SQL | undefined {
  if (!cursor) return undefined;
  const [at, id] = cursor.split('|');
  const date = new Date(at ?? '');
  if (!id || Number.isNaN(date.getTime())) return undefined;
  return or(lt(users.createdAt, date), and(eq(users.createdAt, date), lt(users.id, id)));
}

export async function listUsers(db: Database, query: string | undefined, cursor: string | undefined) {
  const term = query?.trim();
  const pattern = `%${likeEscape(term ?? '')}%`;
  const search = term
    ? or(
        ilike(users.email, pattern),
        ilike(users.firstName, pattern),
        ilike(users.lastName, pattern),
        eq(users.id, term),
      )
    : undefined;

  const rows = await db
    .select({ user: users, groups: groupCountOf })
    .from(users)
    .where(and(search, parseCursor(cursor), isNull(users.deletedAt)))
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(USERS_PAGE + 1);

  const page = rows.slice(0, USERS_PAGE);
  const last = page[page.length - 1]?.user;
  return {
    users: page.map((row) => toAdminUser(row.user, row.groups)),
    nextCursor: rows.length > USERS_PAGE && last ? `${last.createdAt.toISOString()}|${last.id}` : null,
  };
}

export async function userExists(db: Database, id: string, includeDeleted = false) {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, id), includeDeleted ? undefined : isNull(users.deletedAt)))
    .limit(1);
  return Boolean(row);
}

export async function userDetail(db: Database, id: string) {
  const [row] = await db
    .select({ user: users, groups: groupCountOf })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!row) return null;

  const [[owned], [rules], [habitCount], [focus], platforms, history] = await Promise.all([
    db
      .select({ n: count() })
      .from(groups)
      .where(and(eq(groups.ownerId, id), isNull(groups.deletedAt))),
    db
      .select({ n: count() })
      .from(scheduleRules)
      .where(and(eq(scheduleRules.userId, id), isNull(scheduleRules.deletedAt))),
    db
      .select({ n: count() })
      .from(habits)
      .where(and(eq(habits.userId, id), isNull(habits.deletedAt))),
    db
      .select({ minutes: sum(focusSessions.minutes) })
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, id), isNull(focusSessions.deletedAt))),
    db.selectDistinct({ platform: pushTokens.platform }).from(pushTokens).where(eq(pushTokens.userId, id)),
    db
      .select()
      .from(adminAudit)
      .where(and(eq(adminAudit.targetUserId, id), promoHistory))
      .orderBy(desc(adminAudit.createdAt))
      .limit(20),
  ]);

  return {
    ...toAdminUser(row.user, row.groups),
    usage: {
      ownedGroups: owned?.n ?? 0,
      events: rules?.n ?? 0,
      habits: habitCount?.n ?? 0,
      focusMinutes: Number(focus?.minutes ?? 0),
      platforms: platforms.map((p) => p.platform),
    },
    history: history.map(({ action, details, createdAt }) => ({ action, details, createdAt })),
  };
}
