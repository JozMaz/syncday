import { IN_RANGE } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { sumOf, toPoints } from '../charts/buckets';
import { ChartCard } from '../charts/ChartCard';
import { formatValue } from '../charts/scale';
import { ChartGrid } from './ChartGrid';

export function Growth({ stats }: { stats: Stats }) {
  const { series, range } = stats;
  const signups = sumOf(series, (d) => d.signups);

  return (
    <ChartGrid>
      <ChartCard
        title="Registrace"
        summary={`${formatValue(signups)} ${IN_RANGE[range.days]}`}
        points={toPoints(series, range.days, (d) => d.signups, 'sum')}
      />
      <ChartCard
        title="Uživatelé celkem"
        summary={formatValue(series.at(-1)?.total ?? 0)}
        kind="line"
        points={toPoints(series, range.days, (d) => d.total, 'last')}
        note="Smazané účty se nepočítají."
      />
    </ChartGrid>
  );
}
