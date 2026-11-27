import { sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { dailyActivity } from '../db/schema';
import { rowsOf } from './health';

/**
 * Kept to the hour: a pull runs every few seconds of use, and the active-user
 * counts only need the day. `updatedAt` is left alone so peers do not re-pull
 * the profile each time. The row lock makes two pulls at once see each other,
 * so the first visit of a day is counted exactly once; a tester's never is.
 */
export async function markSeen(db: Database, userId: string) {
  const [seen] = rowsOf<{ firstToday: boolean }>(
    await db.execute(sql`
      update users set last_seen_at = now()
      from (
        select id, last_seen_at as before from users
        where id = ${userId} and (last_seen_at is null or last_seen_at < now() - interval '1 hour')
        for update
      ) as prev
      where users.id = prev.id
      returning not users.excluded_from_stats
        and (prev.before is null or prev.before < date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') as "firstToday"
    `),
  );
  if (!seen?.firstToday) return;

  await db
    .insert(dailyActivity)
    .values({ day: sql`(now() at time zone 'UTC')::date`, users: 1 })
    .onConflictDoUpdate({ target: dailyActivity.day, set: { users: sql`${dailyActivity.users} + 1` } });
}
