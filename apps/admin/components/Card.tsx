import type { ReactNode } from 'react';

export function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 ${className}`}
    >
      {title ? <div className="mb-2.5 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{title}</div> : null}
      {children}
    </div>
  );
}
