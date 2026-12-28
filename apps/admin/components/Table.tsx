import type { ReactNode } from 'react';
import { SURFACE } from './surface';

/** A column title, with classes for when it should hide on narrow screens. */
export type Column = string | { label: string; className?: string };

export function Table({ head, children }: { head: Column[]; children: ReactNode }) {
  return (
    <div className={`${SURFACE} overflow-x-auto`}>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-zinc-200/80 dark:border-white/[0.06]">
            {head.map((column) => {
              const { label, className = '' } = typeof column === 'string' ? { label: column } : column;
              return (
                <th
                  key={label}
                  className={`px-4 py-3 text-left text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-zinc-400 uppercase ${className}`}
                >
                  {label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.04]">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ children, muted = false, className = '' }: { children: ReactNode; muted?: boolean; className?: string }) {
  return (
    <td className={`px-4 py-3 whitespace-nowrap ${muted ? 'text-zinc-500 dark:text-zinc-400' : ''} ${className}`}>{children}</td>
  );
}
