import type { Stats } from '@/lib/api/types';
import { Card } from '../Card';
import { formatValue } from '../charts/scale';

/** How far people get, each step as a share of everyone who signed up. */
export function Journey({ stats }: { stats: Stats }) {
  const { users, usage, plans } = stats;
  const steps = [
    { label: 'Registrovaní', value: users.total },
    { label: 'Hotový profil', value: users.onboarded },
    { label: 'Naplánovali událost', value: usage.peopleWithEvents },
    { label: 'Sledují návyk', value: usage.peopleWithHabits },
    { label: 'Aktivní za 30 dní', value: users.active.month },
    { label: 'Platí', value: plans.bySource.store ?? 0 },
  ];
  const base = Math.max(1, users.total);

  return (
    <Card>
      <div className="flex flex-col gap-2.5">
        {steps.map((step) => {
          const share = Math.min(100, (step.value / base) * 100);
          return (
            <div key={step.label} className="grid grid-cols-[9.5rem_1fr_6.5rem] items-center gap-3 text-sm">
              <span className="truncate">{step.label}</span>
              <div className="h-5 rounded-[4px] bg-zinc-100 dark:bg-zinc-800">
                {step.value > 0 ? (
                  <div
                    className="h-full min-w-[2px] rounded-[4px] bg-accent dark:bg-accent-dark"
                    style={{ width: `${share}%` }}
                  />
                ) : null}
              </div>
              <span className="text-right tabular-nums">
                <span className="font-semibold">{formatValue(step.value)}</span>
                <span className="text-zinc-400 dark:text-zinc-500"> · {Math.round(share)} %</span>
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
