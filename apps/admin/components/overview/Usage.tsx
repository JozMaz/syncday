import { IN_RANGE } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { sumOf, toPoints } from '../charts/buckets';
import { ChartCard } from '../charts/ChartCard';
import { formatValue } from '../charts/scale';
import { StatTile, TileGrid } from '../StatTile';
import { ChartGrid } from './ChartGrid';

export function Usage({ stats }: { stats: Stats }) {
  const { usage, series, range } = stats;

  return (
    <div className="flex flex-col gap-3">
      <TileGrid>
        <StatTile label="Skupiny" value={usage.groups} hint={`${usage.groupMembers} členství`} />
        <StatTile label="Události" value={usage.events} hint={`Plánuje ${usage.peopleWithEvents} lidí`} />
        <StatTile label="Návyky" value={usage.habits} hint={`Sleduje ${usage.peopleWithHabits} lidí`} />
      </TileGrid>
      <ChartGrid>
        <ChartCard
          title="Nové události"
          summary={`${formatValue(sumOf(series, (d) => d.events))} ${IN_RANGE[range.days]}`}
          points={toPoints(series, range.days, (d) => d.events, 'sum')}
        />
        <ChartCard
          title="Nové skupiny"
          summary={`${formatValue(sumOf(series, (d) => d.groups))} ${IN_RANGE[range.days]}`}
          points={toPoints(series, range.days, (d) => d.groups, 'sum')}
        />
      </ChartGrid>
    </div>
  );
}
