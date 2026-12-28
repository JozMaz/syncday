'use client';

import { formatExact, isOnline, relative } from '@/lib/api/format';
import { useNow } from '@/lib/hooks/useNow';

const DAY = 86_400_000;

/** A green beacon while someone is in the app, blue for today, grey before that. */
export function LastSeen({ at }: { at: string | null }) {
  const now = useNow();
  const online = isOnline(at, now);
  const today = at !== null && now - new Date(at).getTime() < DAY;

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" title={formatExact(at) || undefined}>
      <span className="relative flex size-2">
        {online ? <span className="absolute inset-0 animate-beacon rounded-full bg-emerald-400" /> : null}
        <span
          className={`relative size-2 rounded-full ${
            online ? 'bg-emerald-500' : today ? 'bg-accent/70 dark:bg-accent-dark/70' : 'bg-zinc-300 dark:bg-zinc-600'
          }`}
        />
      </span>
      <span className={online ? 'font-medium text-emerald-600 dark:text-emerald-400' : ''}>
        {online ? 'v appce' : relative(at, now)}
      </span>
    </span>
  );
}
