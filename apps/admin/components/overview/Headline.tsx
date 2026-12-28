import { AGAINST, IN_RANGE } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { StatTile, TileGrid } from '../StatTile';

const PERCENT = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });

const testersNote = (count: number) => (count === 0 ? '' : count === 1 ? ' · bez 1 testera' : ` · bez ${count} testerů`);

/** The four numbers that say how things stand, each with its recent shape. */
export function Headline({ stats }: { stats: Stats }) {
  const { users, plans, range, series, revenue } = stats;
  const paid = plans.bySource.store ?? 0;
  const share = (part: number) => `${PERCENT.format(users.total ? (part / users.total) * 100 : 0)} %`;
  const counted = series.filter((day) => range.activitySince !== null && day.day >= range.activitySince);
  const mrr = revenue?.metrics.find((metric) => metric.id === 'mrr');
  const money = revenue
    ? new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: revenue.currency, maximumFractionDigits: 0 }).format
    : undefined;

  return (
    <TileGrid>
      <StatTile
        label="Uživatelé celkem"
        icon="users"
        value={users.total}
        hint={`${users.onboarded} s hotovým profilem${testersNote(users.testers)}`}
        trend={series.map((day) => day.total)}
      />
      <StatTile
        label="Aktivní dnes"
        icon="pulse"
        value={users.active.day}
        hint={`${share(users.active.day)} · týden ${users.active.week} · měsíc ${users.active.month}`}
        trend={counted.length > 1 ? counted.map((day) => day.active) : undefined}
      />
      <StatTile
        label={`Registrace ${IN_RANGE[range.days]}`}
        icon="userPlus"
        value={users.signups.current}
        change={{ ...users.signups, against: AGAINST[range.days] }}
        trend={series.map((day) => day.signups)}
      />
      {mrr && money ? (
        <StatTile
          label="MRR"
          icon="wallet"
          value={mrr.value}
          format={money}
          hint={`Platí ${paid} (${share(paid)}) · Pro ${plans.paidByPlan.pro ?? 0} · Team ${plans.paidByPlan.team ?? 0}`}
          trend={revenue?.charts.mrr?.map((point) => point.value)}
        />
      ) : (
        <StatTile
          label="Platící"
          icon="wallet"
          value={paid}
          hint={`${share(paid)} uživatelů · Pro ${plans.paidByPlan.pro ?? 0} · Team ${plans.paidByPlan.team ?? 0}`}
        />
      )}
    </TileGrid>
  );
}
