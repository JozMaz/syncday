import { formatDate, IN_RANGE } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { sumOf, toPoints } from '../charts/buckets';
import { formatValue } from '../charts/scale';
import { TrendCard, type Metric } from '../charts/TrendCard';

function activeNote(since: string | null, from: string) {
  if (!since) return 'Denní aktivita se začne počítat od první synchronizace po nasazení.';
  return since > from ? `Počítáme od ${formatDate(since)}.` : undefined;
}

/** Everything the app records day by day, one measure at a time. */
export function Trends({ stats, className }: { stats: Stats; className?: string }) {
  const { series, range } = stats;
  const since = range.activitySince;
  const counted = series.filter((day) => since !== null && day.day >= since);
  const average = counted.length ? sumOf(counted, (day) => day.active) / counted.length : 0;
  const over = IN_RANGE[range.days];
  const points = (pick: (day: Stats['series'][number]) => number, how: 'sum' | 'last' | 'mean') =>
    toPoints(series, range.days, pick, how);

  const metrics: Metric[] = [
    {
      key: 'active',
      label: 'Aktivní',
      summary: `Ø ${formatValue(Math.round(average * 10) / 10)} denně`,
      points: points((day) => day.active, 'mean'),
      note: activeNote(since, range.from),
    },
    { key: 'signups', label: 'Registrace', summary: `${formatValue(sumOf(series, (d) => d.signups))} ${over}`, points: points((d) => d.signups, 'sum') },
    {
      key: 'total',
      label: 'Uživatelé',
      summary: formatValue(series.at(-1)?.total ?? 0),
      kind: 'line',
      points: points((d) => d.total, 'last'),
      note: 'Smazané účty se nepočítají.',
    },
    { key: 'events', label: 'Události', summary: `${formatValue(sumOf(series, (d) => d.events))} nových ${over}`, points: points((d) => d.events, 'sum') },
    { key: 'groups', label: 'Skupiny', summary: `${formatValue(sumOf(series, (d) => d.groups))} nových ${over}`, points: points((d) => d.groups, 'sum') },
    {
      key: 'focus',
      label: 'Focus',
      summary: `${formatValue(Math.round(sumOf(series, (d) => d.focusMinutes) / 60))} h ${over}`,
      format: (minutes) => `${formatValue(minutes)} min`,
      points: points((d) => d.focusMinutes, 'sum'),
    },
  ];

  return <TrendCard title="Vývoj" icon="chart" metrics={metrics} className={className} />;
}
