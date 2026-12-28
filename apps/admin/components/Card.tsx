import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons';
import { SURFACE } from './surface';

interface Props {
  title?: string;
  icon?: IconName;
  /** Beside the title, e.g. tabs or a link. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Card({ title, icon, action, children, className = '' }: Props) {
  return (
    <section className={`${SURFACE} min-w-0 p-5 ${className}`}>
      {title ? (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-700 dark:text-zinc-200">
            {icon ? (
              <span className="flex size-7 items-center justify-center rounded-lg bg-accent/10 text-accent dark:bg-accent-dark/15 dark:text-accent-dark">
                <Icon name={icon} className="size-3.5" />
              </span>
            ) : null}
            {title}
          </h3>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}
