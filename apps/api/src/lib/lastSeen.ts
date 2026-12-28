import { newId } from '@syncday/core';
import { sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { dailyActivity } from '../db/schema';
import type { DeviceInfo } from './deviceInfo';
import { rowsOf } from './health';

/**
 * Kept to the minute: a pull runs every few seconds of use, and the admin
 * shows minutes. `updatedAt` is left alone so peers do not re-pull the profile
 * each time. The row lock makes two pulls at once see each other, so the first
 * visit of a day is counted exactly once; a tester's never is.
 */
export async function markSeen(db: Database, userId: string, device?: DeviceInfo | null) {
  await Promise.all([stampUser(db, userId), device ? recordDevice(db, userId, device) : null]);
}

async function stampUser(db: Database, userId: string) {
  const [seen] = rowsOf<{ firstToday: boolean }>(
    await db.execute(sql`
      update users set last_seen_at = now()
      from (
        select id, last_seen_at as before from users
        where id = ${userId} and (last_seen_at is null or last_seen_at < now() - interval '1 minute')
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

/**
 * One row per phone, refreshed at most once a minute unless the system or the
 * app changed. Once a build names its model, the row an older build left
 * without one goes, so the same phone is not listed twice.
 */
async function recordDevice(db: Database, userId: string, device: DeviceInfo) {
  const { platform, model, osVersion, appVersion, appBuild } = device;
  await db.execute(sql`
    with saved as (
      insert into user_devices (id, user_id, platform, model, os_version, app_version, app_build)
      values (${newId()}, ${userId}, ${platform}, ${model}, ${osVersion}, ${appVersion}, ${appBuild})
      on conflict (user_id, platform, model) do update set
        os_version = excluded.os_version,
        app_version = excluded.app_version,
        app_build = excluded.app_build,
        last_seen_at = now()
      where user_devices.last_seen_at < now() - interval '1 minute'
        or user_devices.os_version is distinct from excluded.os_version
        or user_devices.app_version is distinct from excluded.app_version
        or user_devices.app_build is distinct from excluded.app_build
      returning 1
    )
    delete from user_devices
    where user_id = ${userId} and platform = ${platform} and model = '' and ${model} <> ''
      and exists (select 1 from saved)
  `);
}
