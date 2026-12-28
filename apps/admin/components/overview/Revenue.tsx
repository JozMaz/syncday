import { IN_RANGE } from '@/lib/api/format';
import type { RevenuePoint, Stats } from '@/lib/api/types';
import { Card } from '../Card';
import { fromPeriods } from '../charts/buckets';
import { formatValue } from '../charts/scale';
import { TrendCard, type Metric } from '../charts/TrendCard';

const NAMES: Record<string, string> = {
  mrr: 'MRR',
  revenue: 'Příjmy za 28 dní',
  active_subscriptions: 'Aktivní předplatná',
  active_trials: 'Aktivní zkušební',
  new_customers: 'Noví zákazníci za 28 dní',
  active_users: 'Aktivní zákazníci za 28 dní',
};

const ORDER = Object.keys(NAMES);
const rank = (id: string) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);
const NUMBER = new Intl.NumberFormat('cs-CZ');
const last = (points: RevenuePoint[]) => points.at(-1)?.value ?? 0;
const total = (points: RevenuePoint[]) => points.reduce((sum, point) => sum + point.value, 0);

/** RevenueCat's figures beside one chart of them, a tab per measure. */
export function Revenue({ stats }: { stats: Stats }) {
  const { revenue, range } = stats;

  if (!revenue) {
    return (
      <Card title="Příjmy" icon="wallet">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          RevenueCat teď neodpovídá nebo není připojený, proto tu chybí MRR a příjmy. Worker potřebuje{' '}
          <code>REVENUECAT_V2_KEY</code> s právy na metriky a <code>REVENUECAT_PROJECT_ID</code>.
        </p>
      </Card>
    );
  }

  const currency = new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: revenue.currency, maximumFractionDigits: 0 });
  const money = (value: number) => currency.format(value);
  const chart = (key: keyof typeof revenue.charts) => revenue.charts[key] ?? [];
  const metrics: Metric[] = [
    { key: 'revenue', label: 'Příjmy', kind: 'bar', format: money, summary: `${money(total(chart('revenue')))} ${IN_RANGE[range.days]}`, points: fromPeriods(chart('revenue'), range.days) },
    { key: 'mrr', label: 'MRR', kind: 'line', format: money, summary: money(last(chart('mrr'))), points: fromPeriods(chart('mrr'), range.days) },
    { key: 'actives', label: 'Předplatná', kind: 'line', summary: formatValue(last(chart('actives'))), points: fromPeriods(chart('actives'), range.days) },
    { key: 'trials', label: 'Zkušební', kind: 'line', summary: formatValue(last(chart('trials'))), points: fromPeriods(chart('trials'), range.days) },
  ];
  const shown = metrics.filter((metric) => metric.points.length > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {shown.length > 0 ? (
        <TrendCard title="Příjmy" icon="wallet" metrics={shown} className="lg:col-span-2" />
      ) : (
        <Card title="Příjmy" icon="wallet" className="lg:col-span-2">
          <p className="text-sm text-zinc-500">Grafy z RevenueCatu se teď nenačetly, zkus to za pár minut.</p>
        </Card>
      )}
      <Card title="RevenueCat" icon="layers">
        <dl className="flex flex-col divide-y divide-zinc-100 dark:divide-white/[0.05]">
          {[...revenue.metrics]
            .sort((a, b) => rank(a.id) - rank(b.id))
            .map((metric) => (
              <div key={metric.id} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-sm text-zinc-500 dark:text-zinc-400">{NAMES[metric.id] ?? metric.name}</dt>
                <dd className="font-mono text-[15px] font-semibold tabular-nums">
                  {metric.unit === '$' ? money(metric.value) : NUMBER.format(metric.value)}
                </dd>
              </div>
            ))}
        </dl>
        <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">
          V {revenue.currency}, obnovuje se nejvýš jednou za pět minut.
        </p>
      </Card>
    </div>
  );
}
