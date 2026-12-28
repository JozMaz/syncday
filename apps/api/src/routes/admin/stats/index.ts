import type { Database } from '../../../db/client';
import type { Env } from '../../../lib/env';
import { devices } from './devices';
import { people, plans } from './people';
import { rangeOf, type StatRange } from './range';
import { revenue } from './revenue';
import { activitySince, dailySeries } from './series';
import { usage } from './usage';

export { parseRange, STAT_RANGES } from './range';

export async function loadStats(db: Database, env: Env, days: StatRange) {
  const range = rangeOf(days);
  const [users, planCounts, usageCounts, series, since, earnings, phones] = await Promise.all([
    people(db, range),
    plans(db),
    usage(db),
    dailySeries(db, range),
    activitySince(db),
    revenue(env, range),
    devices(db),
  ]);

  return {
    range: { days, from: range.dayList[0], to: range.dayList.at(-1), activitySince: since },
    users,
    plans: planCounts,
    usage: usageCounts,
    series,
    revenue: earnings,
    devices: phones,
  };
}
