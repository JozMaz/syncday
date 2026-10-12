import { newId } from '@syncday/core';
import { and, eq, isNull, min } from 'drizzle-orm';
import type { Database } from '../db/client';
import { sessions, users } from '../db/schema';
import { createRefreshToken, hashRefreshToken, refreshExpiry, signAccessToken } from './tokens';

/** However often it is refreshed, a sign-in ends after this long and has to be made again. */
const FAMILY_MAX_DAYS = 180;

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

  if (session.revokedAt || session.expiresAt < now) {
    await endFamily();
    return null;
  }

  const [claimed] = await db
    .update(sessions)
    .set({ revokedAt: now })
    .where(and(eq(sessions.id, session.id), isNull(sessions.revokedAt)))
    .returning({ id: sessions.id });
  if (!claimed) {
    await endFamily();
    return null;
  }

  const [family] = await db
    .select({ startedAt: min(sessions.createdAt) })
    .from(sessions)
    .where(eq(sessions.familyId, session.familyId));
  const startedAt = family?.startedAt ? new Date(family.startedAt) : now;
  if (now.getTime() - startedAt.getTime() > FAMILY_MAX_DAYS * 86_400_000) {
    await endFamily();
    return null;
  }

  const [user] = await db
    .select({ deletedAt: users.deletedAt })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  if (!user || user.deletedAt) return null;

  return { userId: session.userId, deviceId: session.deviceId, familyId: session.familyId };
}

export async function revokeRefreshToken(db: Database, token: string) {
  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.tokenHash, await hashRefreshToken(token)), isNull(sessions.revokedAt)));
}
