import type { Env } from '../../lib/env';

export interface RevenueMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
}

interface OverviewResponse {
  metrics?: { id: string; name: string; value: number; unit: string }[];
}

/**
 * MRR, trials and subscribers as RevenueCat counts them. Optional: without a
 * v2 key the admin simply leaves the revenue tiles out.
 */
export async function revenueOverview(env: Env): Promise<RevenueMetric[] | null> {
  const { REVENUECAT_V2_KEY: key, REVENUECAT_PROJECT_ID: project } = env;
  if (!key || !project) return null;

  try {
    const response = await fetch(
      `https://api.revenuecat.com/v2/projects/${encodeURIComponent(project)}/metrics/overview`,
      { headers: { Authorization: `Bearer ${key}` } },
    );
    if (!response.ok) return null;
    const body = (await response.json()) as OverviewResponse;
    return (body.metrics ?? []).map(({ id, name, value, unit }) => ({ id, name, value, unit }));
  } catch {
    return null;
  }
}
