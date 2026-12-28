import type { UserDetail } from '@/lib/api/types';
import { Icon, type IconName } from '../icons';
import { Skeleton } from '../QueryState';
import { CAPTION } from '../surface';

const HOURS = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });

/** Under an hour in minutes, then hours, to one decimal while it still matters. */
export function focusTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return `${HOURS.format(hours < 10 ? hours : Math.round(hours))} h`;
}

function Metric({ icon, label, value, hint }: { icon: IconName; label: string; value: string | number; hint?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-zinc-200/70 bg-white p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:border-white/[0.06] dark:bg-white/[0.03] dark:shadow-none">
      <dt className={`flex items-center gap-1.5 ${CAPTION}`}>
        <Icon name={icon} className="size-3.5 text-accent dark:text-accent-dark" />
        {label}
      </dt>
      <dd className="mt-1.5 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
        {hint ? <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{hint}</span> : null}
      </dd>
    </div>
  );
}

/** How much they have in the app; never what it is. */
export function UserMetrics({ user }: { user: UserDetail }) {
  const { usage } = user;
  return (
    <dl className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
      <Metric icon="calendar" label="Události" value={usage.events} />
      <Metric icon="repeat" label="Návyky" value={usage.habits} />
      <Metric icon="users" label="Skupiny" value={user.groups} hint={usage.ownedGroups ? `${usage.ownedGroups} vlastní` : undefined} />
      <Metric icon="target" label="Focus" value={focusTime(usage.focusMinutes)} />
    </dl>
  );
}

export function UserMetricsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
      {[0, 1, 2, 3].map((key) => (
        <Skeleton key={key} className="h-[84px] rounded-2xl" />
      ))}
    </div>
  );
}
