import type { ReactNode } from 'react';

interface Props {
  title: string;
  /** A small line above the title, e.g. a greeting. */
  eyebrow?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, eyebrow, subtitle, actions }: Props) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1.5 text-xs font-semibold tracking-[0.14em] text-accent uppercase dark:text-accent-dark">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="bg-linear-to-br from-zinc-950 to-zinc-600 bg-clip-text text-[30px] leading-tight font-semibold tracking-tight text-transparent dark:from-white dark:to-zinc-400">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({ children, hint, className = 'mt-9 mb-3.5' }: { children: string; hint?: string; className?: string }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${className}`}>
      <h2 className="text-[15px] font-semibold tracking-tight">{children}</h2>
      {hint ? <span className="text-xs text-zinc-400">{hint}</span> : null}
    </div>
  );
}
