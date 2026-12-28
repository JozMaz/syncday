import { ApiError } from '@/lib/api/client';
import { Icon } from './icons';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-shimmer rounded-xl bg-[linear-gradient(90deg,rgb(0_0_0/0.04)_0%,rgb(0_0_0/0.08)_50%,rgb(0_0_0/0.04)_100%)] bg-size-[200%_100%] dark:bg-[linear-gradient(90deg,rgb(255_255_255/0.03)_0%,rgb(255_255_255/0.07)_50%,rgb(255_255_255/0.03)_100%)] ${className}`}
    />
  );
}

/** Loading and failure look the same everywhere; a 403 means this account is not an admin. */
export function QueryState({ loading, error, rows = 3 }: { loading: boolean; error: unknown; rows?: number }) {
  if (loading) {
    return (
      <div className="flex flex-col gap-3" aria-label="Načítám…">
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
    );
  }
  if (!error) return null;
  const message =
    error instanceof ApiError && error.status === 403
      ? 'Tenhle e-mail nemá v Syncday účet s admin rolí.'
      : error instanceof Error
        ? error.message
        : 'Něco se nepovedlo';
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/5 dark:text-rose-300">
      <Icon name="alert" />
      {message}
    </div>
  );
}
