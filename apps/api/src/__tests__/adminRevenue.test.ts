import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../lib/env';
import { rangeOf } from '../routes/admin/stats/range';
import { revenue } from '../routes/admin/stats/revenue';
import { forgetMetrics } from '../routes/admin/stats/revenueCat';

const env = { REVENUECAT_V2_KEY: 'sk_metrics', REVENUECAT_PROJECT_ID: 'proj1' } as Env;
const range = rangeOf(30, new Date('2026-11-27T12:00:00Z'));
const nov26 = Date.UTC(2026, 10, 26) / 1000;
const nov27 = Date.UTC(2026, 10, 27) / 1000;

function stubRevenueCat(overview: Response | (() => Response)) {
  const fetch = vi.fn(async (input: string | URL | Request) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    if (url.pathname.endsWith('/metrics/overview')) return typeof overview === 'function' ? overview() : overview;
    return Response.json({
      values: [
        { cohort: nov26, measure: 0, value: 120, incomplete: false },
        { cohort: nov26, measure: 1, value: 3, incomplete: false },
        { cohort: nov27, measure: 0, value: 40, incomplete: true },
      ],
    });
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

beforeEach(() => forgetMetrics());
afterEach(() => vi.unstubAllGlobals());

describe('admin revenue', () => {
  it('reads the overview and each chart, keeping only the main measure', async () => {
    const fetch = stubRevenueCat(
      Response.json({ currency: 'USD', metrics: [{ id: 'mrr', name: 'MRR', value: 99, unit: '$', period: 'P28D' }] }),
    );
    const result = await revenue(env, range);

    expect(result?.currency).toBe('USD');
    expect(result?.metrics).toEqual([{ id: 'mrr', name: 'MRR', value: 99, unit: '$' }]);
    expect(result?.charts.revenue).toEqual([
      { start: '2026-11-26', value: 120, incomplete: false },
      { start: '2026-11-27', value: 40, incomplete: true },
    ]);
    const chartCall = fetch.mock.calls.map(([url]) => String(url)).find((url) => url.includes('/charts/mrr'))!;
    expect(new URL(chartCall).searchParams.get('start_date')).toBe('2026-10-29');
    expect(new URL(chartCall).searchParams.get('resolution')).toBe('0');
  });

  it('asks RevenueCat once for a view opened twice in a row', async () => {
    const fetch = stubRevenueCat(() => Response.json({ currency: 'USD', metrics: [] }));
    await revenue(env, range);
    await revenue(env, range);
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it('leaves revenue out when RevenueCat refuses the key, and tries again next time', async () => {
    const fetch = stubRevenueCat(() => new Response('{}', { status: 403 }));
    expect(await revenue(env, range)).toBeNull();
    await revenue(env, range);
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/metrics/overview'))).toHaveLength(2);
  });

  it('stays quiet without a key', async () => {
    const fetch = stubRevenueCat(Response.json({}));
    expect(await revenue({} as Env, range)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
