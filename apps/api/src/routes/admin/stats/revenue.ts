import type { Env } from '../../../lib/env';
import type { Range, StatRange } from './range';
import { readMetrics } from './revenueCat';

export interface RevenueMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
}

export interface RevenuePoint {
  /** The UTC day the period starts. */
  start: string;
  value: number;
  /** The period is still running, so its number will move. */
  incomplete: boolean;
}

export const REVENUE_CHARTS = ['revenue', 'mrr', 'actives', 'trials'] as const;
type RevenueChart = (typeof REVENUE_CHARTS)[number];

export interface Revenue {
  currency: string;
  metrics: RevenueMetric[];
  charts: Record<RevenueChart, RevenuePoint[] | null>;
}

interface Overview {
  currency?: string;
  metrics?: RevenueMetric[];
}

interface ChartData {
  values?: { cohort: number; measure: number; value: number; incomplete?: boolean }[];
}

/** RevenueCat's resolution ids: days, weeks and months, as the admin groups its own charts. */
const RESOLUTION: Record<StatRange, string> = { 7: '0', 30: '0', 90: '1', 365: '2' };

async function chart(key: string, project: string, name: RevenueChart, range: Range): Promise<RevenuePoint[] | null> {
  const query = new URLSearchParams({
    start_date: range.dayList[0]!,
    end_date: range.dayList.at(-1)!,
    resolution: RESOLUTION[range.days],
  });
  const body = await readMetrics<ChartData>(key, `/projects/${project}/charts/${name}?${query}`);
  if (!body?.values) return null;
  return body.values
    .filter((point) => point.measure === 0)
    .map((point) => ({
      start: new Date(point.cohort * 1000).toISOString().slice(0, 10),
      value: point.value,
      incomplete: point.incomplete ?? false,
    }));
}

/**
 * MRR, revenue, subscriptions and trials as RevenueCat counts them. Optional:
 * without a v2 key the admin says how to connect one instead.
 */
export async function revenue(env: Env, range: Range): Promise<Revenue | null> {
  const { REVENUECAT_V2_KEY: key, REVENUECAT_PROJECT_ID: rawProject } = env;
  if (!key || !rawProject) return null;
  const project = encodeURIComponent(rawProject);

  const [overview, ...series] = await Promise.all([
    readMetrics<Overview>(key, `/projects/${project}/metrics/overview`),
    ...REVENUE_CHARTS.map((name) => chart(key, project, name, range)),
  ]);
  if (!overview) return null;

  return {
    currency: overview.currency ?? 'USD',
    metrics: (overview.metrics ?? []).map(({ id, name, value, unit }) => ({ id, name, value, unit })),
    charts: Object.fromEntries(REVENUE_CHARTS.map((name, index) => [name, series[index] ?? null])) as Revenue['charts'],
  };
}
