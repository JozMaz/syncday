import { sql } from 'drizzle-orm';
import type { Database } from '../../../db/client';
import { userDevices, users } from '../../../db/schema';
import { rowsOf } from '../../../lib/health';

type Tally = Record<string, number>;

const add = (into: Tally, key: string) => {
  into[key] = (into[key] ?? 0) + 1;
};

/**
 * Each counted person once, by the phone they used last: its model as
 * `platform|model` and its system as `platform|major`.
 */
export async function devices(db: Database) {
  const rows = rowsOf<{ platform: string; model: string; osVersion: string | null }>(
    await db.execute(sql`
      select distinct on (d.user_id) d.platform, d.model, d.os_version as "osVersion"
      from ${userDevices} d
      join ${users} u on u.id = d.user_id
      where u.deleted_at is null and not u.excluded_from_stats
      order by d.user_id, d.last_seen_at desc
    `),
  );

  const models: Tally = {};
  const systems: Tally = {};
  for (const { platform, model, osVersion } of rows) {
    add(models, `${platform}|${model}`);
    add(systems, `${platform}|${osVersion?.split('.')[0] ?? ''}`);
  }
  return { people: rows.length, models, systems };
}
