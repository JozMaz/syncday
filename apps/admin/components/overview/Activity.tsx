import { formatDate, IN_RANGE } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { sumOf, toPoints } from '../charts/buckets';
import { ChartCard } from '../charts/ChartCard';
import { formatValue } from '../charts/scale';
import { ChartGrid } from './ChartGrid';

function activeNote(since: string | null, from: string) {
  if (!since) return 'Denní aktivita se začne počítat od první synchronizace po nasazení.';
  return since > from ? `Počítáme od ${formatDate(since)}.` : undefined;
}

export function Activity({ stats }: { stats: Stats }) {
  const { series, range } = stats;
  const since = range.activitySince;
  const counted = series.filter((d) => since !== null && d.day >= since);
  const average = counted.length ? sumOf(counted, (d) => d.active) / counted.length : 0;
  const focusHours = sumOf(series, (d) => d.focusMinutes) / 60;
  const grouped = range.days > 30;

  return (
    <ChartGrid>
      <ChartCard
        title={grouped ? 'Aktivní uživatelé, průměr za den' : 'Aktivní uživatelé za den'}
        summary={`Ø ${formatValue(Math.round(average * 10) / 10)} denně`}
        points={toPoints(series, range.days, (d) => d.active, 'mean')}
        note={activeNote(since, range.from)}
      />
      <ChartCard
        title="Focus"
        summary={`${formatValue(Math.round(focusHours))} h ${IN_RANGE[range.days]}`}
        format={(minutes) => `${formatValue(minutes)} min`}
        points={toPoints(series, range.days, (d) => d.focusMinutes, 'sum')}
      />
    </ChartGrid>
  );
}
