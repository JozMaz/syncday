import type { Stats } from '@/lib/api/types';
import { Card } from '../Card';
import { StatTile, TileGrid } from '../StatTile';
import { RevenueCharts } from './RevenueCharts';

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

export function Revenue({ stats }: { stats: Stats }) {
  const { revenue, range } = stats;

  if (!revenue) {
    return (
      <Card>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          RevenueCat teď neodpovídá nebo není připojený, proto tu chybí MRR a příjmy. Worker potřebuje{' '}
          <code>REVENUECAT_V2_KEY</code> s právy na metriky a <code>REVENUECAT_PROJECT_ID</code>.
        </p>
      </Card>
    );
  }

  const currency = new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: revenue.currency, maximumFractionDigits: 0 });
  const money = (value: number) => currency.format(value);

  return (
    <div className="flex flex-col gap-3">
      <TileGrid>
        {[...revenue.metrics].sort((a, b) => rank(a.id) - rank(b.id)).map((metric) => (
          <StatTile
            key={metric.id}
            label={NAMES[metric.id] ?? metric.name}
            value={metric.unit === '$' ? money(metric.value) : NUMBER.format(metric.value)}
          />
        ))}
      </TileGrid>
      <RevenueCharts charts={revenue.charts} money={money} days={range.days} />
      <p className="text-xs text-zinc-400 dark:text-zinc-500">
        Podle RevenueCatu, v {revenue.currency}. Čísla se obnovují nejvýš jednou za pět minut.
      </p>
    </div>
  );
}
