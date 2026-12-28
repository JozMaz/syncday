import type { Stats } from '@/lib/api/types';
import { Card } from '../Card';
import { formatValue } from '../charts/scale';
import { CAPTION } from '../surface';

const PERCENT = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });

/** What people have made in the app and how many have Pro, as plain counts. */
export function UsageCard({ stats }: { stats: Stats }) {
  const { usage, plans, users } = stats;
  const paid = plans.bySource.store ?? 0;
  const cells = [
    { label: 'Skupiny', value: formatValue(usage.groups), hint: `${usage.groupMembers} členství` },
    { label: 'Události', value: formatValue(usage.events), hint: `plánuje ${usage.peopleWithEvents}` },
    { label: 'Návyky', value: formatValue(usage.habits), hint: `sleduje ${usage.peopleWithHabits}` },
    { label: 'Na zkoušku', value: formatValue(plans.bySource.trial ?? 0), hint: '7denní Pro' },
    { label: 'Pro zdarma', value: formatValue(plans.bySource.promo ?? 0), hint: 'z adminu' },
    { label: 'Konverze', value: `${PERCENT.format(users.total ? (paid / users.total) * 100 : 0)} %`, hint: `platí ${paid}` },
  ];

  return (
    <Card title="Používání" icon="layers">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-zinc-200/60 dark:bg-white/[0.06]">
        {cells.map((cell) => (
          <div key={cell.label} className="bg-white/90 p-3.5 dark:bg-zinc-900/90">
            <dt className={CAPTION}>{cell.label}</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums">{cell.value}</dd>
            <dd className="text-xs text-zinc-400">{cell.hint}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
