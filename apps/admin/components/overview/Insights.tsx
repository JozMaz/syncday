'use client';

import type { Insight, InsightTone } from '@/lib/insights';
import { Icon } from '../icons';

const TONE: Record<InsightTone, string> = {
  up: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-300',
  down: 'text-rose-600 bg-rose-500/10 dark:text-rose-300',
  info: 'text-accent bg-accent/10 dark:text-accent-dark',
  warn: 'text-amber-600 bg-amber-500/10 dark:text-amber-300',
};

/** What stands out in the numbers, said in a sentence each. */
export function Insights({ items }: { items: Insight[] }) {
  if (items.length === 0) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-accent/15 bg-linear-to-r from-accent/[0.07] via-violet-500/[0.06] to-transparent p-4 dark:border-accent-dark/20">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-accent uppercase dark:text-accent-dark">
        <Icon name="sparkles" className="size-3.5" />
        Postřehy
      </div>
      <ul className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <li
            key={item.key}
            className="flex animate-rise items-center gap-2 rounded-xl border border-zinc-200/70 bg-white/80 py-1.5 pr-3 pl-1.5 text-sm backdrop-blur dark:border-white/[0.07] dark:bg-white/[0.04]"
            style={{ animationDelay: `${index * 70}ms` }}
          >
            <span className={`flex size-6 items-center justify-center rounded-lg ${TONE[item.tone]}`}>
              <Icon name={item.icon} className="size-3.5" />
            </span>
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
