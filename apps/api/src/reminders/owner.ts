import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Database } from '../db/client';
import { pushTokens, sessions } from '../db/schema';
import type { ReminderPlan } from './plan';

/**
 * Whether the device is still the account's: its token is registered to the
 * account and the app is signed in on it. Signing out, a session the server
 * ended, a deleted account or the phone passing to someone else all fail it.
 */
export async function stillSignedIn(
  db: Database,
  plan: Pick<ReminderPlan, 'userId' | 'deviceId' | 'token'>,
  now = new Date(),
): Promise<boolean> {
  const [row] = await db
    .select({ id: pushTokens.id })
    .from(pushTokens)
    .innerJoin(
      sessions,
      and(
        eq(sessions.userId, pushTokens.userId),
        eq(sessions.deviceId, plan.deviceId),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, now),
      ),
    )
    .where(and(eq(pushTokens.token, plan.token), eq(pushTokens.userId, plan.userId)))
    .limit(1);
  return row !== undefined;
}
