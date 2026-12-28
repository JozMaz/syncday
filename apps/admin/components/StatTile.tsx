'use client';

import type { ReactNode } from 'react';
import { useCountUp } from '@/lib/hooks/useCountUp';
import { Sparkline } from './charts/Sparkline';
import { Delta } from './Delta';
import { Icon, type IconName } from './icons';
import { Spotlight } from './Spotlight';
import { CAPTION, SURFACE } from './surface';

const NUMBER = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 0 });

interface Props {
  label: string;
  value: number;
  format?: (value: number) => string;
  icon?: IconName;
  hint?: ReactNode;
  /** Compared with the period before, e.g. "oproti předchozím 30 dnům". */
  change?: { current: number; previous: number; against: string };
  trend?: number[];
}

export function StatTile({ label, value, format = NUMBER.format, icon, hint, change, trend }: Props) {
  const shown = useCountUp(value);

  return (
    <Spotlight className={`${SURFACE} flex min-w-0 flex-col gap-2 p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-2">
        <span className={CAPTION}>{label}</span>
        {icon ? (
          <span className="flex size-8 items-center justify-center rounded-xl bg-linear-to-br from-accent/15 to-violet-500/15 text-accent ring-1 ring-accent/10 ring-inset dark:text-accent-dark">
            <Icon name={icon} className="size-4" />
          </span>
        ) : null}
      </div>
      <div className="truncate font-mono text-[26px] leading-none font-semibold tracking-tight tabular-nums sm:text-[32px]">{format(shown)}</div>
      {change ? <Delta {...change} /> : null}
      {hint ? <div className="text-xs text-zinc-400 dark:text-zinc-500">{hint}</div> : null}
      {trend ? <Sparkline values={trend} className="mt-auto pt-2" /> : null}
    </Spotlight>
  );
}

export function TileGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</div>;
}
