import { IN_RANGE } from '@/lib/api/format';
import type { RevenueChart, RevenuePoint, Stats } from '@/lib/api/types';
import { fromPeriods } from '../charts/buckets';
import { ChartCard } from '../charts/ChartCard';
import { formatValue } from '../charts/scale';
import { ChartGrid } from './ChartGrid';

type Charts = Record<RevenueChart, RevenuePoint[] | null>;

const last = (points: RevenuePoint[]) => points.at(-1)?.value ?? 0;
const total = (points: RevenuePoint[]) => points.reduce((sum, point) => sum + point.value, 0);

interface Props {
  charts: Charts;
  money: (value: number) => string;
  days: Stats['range']['days'];
}

export function RevenueCharts({ charts, money, days }: Props) {
  const cards = [
    { key: 'revenue', title: 'Příjmy', kind: 'bar', format: money, summary: (p: RevenuePoint[]) => `${money(total(p))} ${IN_RANGE[days]}` },
    { key: 'mrr', title: 'MRR', kind: 'line', format: money, summary: (p: RevenuePoint[]) => money(last(p)) },
    { key: 'actives', title: 'Aktivní předplatná', kind: 'line', format: formatValue, summary: (p: RevenuePoint[]) => formatValue(last(p)) },
    { key: 'trials', title: 'Aktivní zkušební', kind: 'line', format: formatValue, summary: (p: RevenuePoint[]) => formatValue(last(p)) },
  ] as const;
  const shown = cards.filter((card) => charts[card.key]?.length);

  if (shown.length === 0) {
    return <p className="text-sm text-zinc-500">Grafy z RevenueCatu se teď nenačetly, zkus to za pár minut.</p>;
  }

  return (
    <ChartGrid>
      {shown.map((card) => {
        const points = charts[card.key]!;
        return (
          <ChartCard
            key={card.key}
            title={card.title}
            summary={card.summary(points)}
            kind={card.kind}
            format={card.format}
            points={fromPeriods(points, days)}
          />
        );
      })}
    </ChartGrid>
  );
}
