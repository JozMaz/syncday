import { newId } from '@syncday/core';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { sessions, users, type SessionRow } from '../db/schema';
import { createRefreshToken, hashRefreshToken, refreshExpiry, signAccessToken } from './tokens';

export async function issueSession(
  db: Database,
  secret: string,
  userId: string,
  deviceId: string | null | undefined,
  familyId = newId(),
) {
  const refreshToken = createRefreshToken();
  await db.insert(sessions).values({
    id: newId(),
    userId,
    tokenHash: await hashRefreshToken(refreshToken),
    familyId,
    deviceId: deviceId ?? null,
    expiresAt: refreshExpiry(),
  });

  return { accessToken: await signAccessToken(secret, { sub: userId }), refreshToken };
}

/**
 * Spends a refresh token, or returns null. The token is claimed with a single
 * conditional update, so two requests racing with the same token cannot both
 * win: the loser is treated as a replay and the whole sign-in is ended, which
 * is what makes a stolen token useless once the real app refreshes.
 *
 * One spent token is let through: the one whose replacement was never used.
 * A phone that lost the answer to its refresh (the app was suspended, the
 * train went into a tunnel) still holds the old token and nothing else, and
 * would otherwise be signed out for it. The unused replacement is ended in its
 * place and marked, so if it ever turns up, two parties held the sign-in and
 * all of it ends.
 */
export async function claimRefreshToken(db: Database, token: string) {
  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.tokenHash, await hashRefreshToken(token)))
    .limit(1);
  if (!session) return null;

  const now = new Date();
  const endFamily = () =>
    db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.familyId, session.familyId), isNull(sessions.revokedAt)));

  if (session.expiresAt < now) {
    await endFamily();
    return null;
  }

  if (session.revokedAt) {
    if (session.supersededAt || !(await supersedeUnused(db, session, now))) {
      await endFamily();
      return null;
    }
  } else {
    const [claimed] = await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.id, session.id), isNull(sessions.revokedAt)))
      .returning({ id: sessions.id });
    if (!claimed) {
      await endFamily();
      return null;
    }
  }

  const [user] = await db
    .select({ deletedAt: users.deletedAt })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  if (!user || user.deletedAt) return null;

  return { userId: session.userId, deviceId: session.deviceId, familyId: session.familyId };
}

/**
 * Ends the one live token issued straight after `spent`, when that is all that
 * came after it. False when the sign-in has moved on, or was signed out.
 */
async function supersedeUnused(db: Database, spent: SessionRow, now: Date): Promise<boolean> {
  const after = await db
    .select({ id: sessions.id, revokedAt: sessions.revokedAt, expiresAt: sessions.expiresAt })
    .from(sessions)
    // Compared inside the database: its timestamps are finer than a JavaScript date.
    .where(
      and(
        eq(sessions.familyId, spent.familyId),
        sql`${sessions.createdAt} > (select created_at from sessions where id = ${spent.id})`,
      ),
    )
    .orderBy(asc(sessions.createdAt))
    .limit(2);
  const [replacement] = after;
  if (after.length !== 1 || !replacement || replacement.revokedAt || replacement.expiresAt < now) return false;

  const [ended] = await db
    .update(sessions)
    .set({ revokedAt: now, supersededAt: now })
    .where(and(eq(sessions.id, replacement.id), isNull(sessions.revokedAt)))
    .returning({ id: sessions.id });
  return ended !== undefined;
}

export async function revokeRefreshToken(db: Database, token: string) {
  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.tokenHash, await hashRefreshToken(token)), isNull(sessions.revokedAt)));
}
