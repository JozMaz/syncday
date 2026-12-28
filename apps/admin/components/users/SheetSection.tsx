import type { ReactNode } from 'react';
import { Icon, type IconName } from '../icons';

/** One block of the user sheet: a small titled panel. */
export function SheetSection({
  title,
  icon,
  aside,
  children,
}: {
  title: string;
  icon: IconName;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-zinc-200/70 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[13px] font-semibold text-zinc-700 dark:text-zinc-200">
          <span className="flex size-6 items-center justify-center rounded-lg bg-white text-zinc-500 shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-zinc-900/[0.06] dark:bg-white/[0.06] dark:text-zinc-300 dark:shadow-none dark:ring-white/[0.06]">
            <Icon name={icon} className="size-3.5" />
          </span>
          {title}
        </h3>
        {aside}
      </header>
      {children}
    </section>
  );
}
