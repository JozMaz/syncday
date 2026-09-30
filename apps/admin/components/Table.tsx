import type { ReactNode } from 'react';

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full border-collapse bg-white text-sm dark:bg-zinc-900">
        <thead>
          <tr>
            {head.map((label) => (
              <th
                key={label}
                className="bg-zinc-50 px-3.5 py-2.5 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-zinc-500 uppercase dark:bg-zinc-800/60 dark:text-zinc-400"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  return (
    <td className={`px-3.5 py-2.5 whitespace-nowrap ${muted ? 'text-zinc-500 dark:text-zinc-400' : ''}`}>{children}</td>
  );
}
