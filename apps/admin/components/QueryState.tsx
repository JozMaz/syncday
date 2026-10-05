import { ApiError } from '@/lib/api/client';

/** Loading and failure look the same everywhere; a 403 means this account is not an admin. */
export function QueryState({ loading, error }: { loading: boolean; error: unknown }) {
  if (loading) return <p className="text-zinc-500">Načítám…</p>;
  if (!error) return null;
  const message =
    error instanceof ApiError && error.status === 403
      ? 'Tenhle e-mail nemá v Syncday účet s admin rolí.'
      : error instanceof Error
        ? error.message
        : 'Něco se nepovedlo';
  return <p className="text-sm text-red-600 dark:text-red-400">{message}</p>;
}
