import { and, eq, isNull, lt, or, sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { users } from '../db/schema';

/**
 * Kept to the hour: a pull runs every few seconds of use, and the active-user
 * counts only need the day. `updatedAt` is left alone so peers do not re-pull
 * the profile each time.
 */
export async function markSeen(db: Database, userId: string) {
  await db
    .update(users)
    .set({ lastSeenAt: sql`now()` })
    .where(
      and(
        eq(users.id, userId),
        or(isNull(users.lastSeenAt), lt(users.lastSeenAt, sql`now() - interval '1 hour'`)),
      ),
    );
}
