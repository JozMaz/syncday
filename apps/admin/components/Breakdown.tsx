/** A small tally, largest first, each row with its share of the whole. */
export function Breakdown({
  values,
  labels = {},
  label,
  limit = 6,
}: {
  values: Record<string, number>;
  labels?: Record<string, string> | ((key: string) => string);
  label?: string;
  limit?: number;
}) {
  const rows = Object.entries(values).sort(([, a], [, b]) => b - a);
  const total = rows.reduce((sum, [, count]) => sum + count, 0);
  const shown = rows.slice(0, limit);
  const rest = rows.slice(limit).reduce((sum, [, count]) => sum + count, 0);
  const name = (key: string) => (typeof labels === 'function' ? labels(key) : (labels[key] ?? key));

  if (rows.length === 0) return <p className="py-6 text-center text-sm text-zinc-400">Zatím nic</p>;

  return (
    <ul className="flex flex-col gap-3 text-sm" aria-label={label}>
      {[...shown.map(([key, count]) => [name(key), count] as const), ...(rest ? [['Ostatní', rest] as const] : [])].map(
        ([title, count]) => {
          const share = total ? Math.round((count / total) * 100) : 0;
          return (
            <li key={title}>
              <div className="flex justify-between gap-3">
                <span className="truncate">{title}</span>
                <span className="shrink-0 text-zinc-500 tabular-nums dark:text-zinc-400">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">{count}</span> · {share} %
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-linear-to-r from-accent to-violet-500 transition-[width] duration-700 ease-out"
                  style={{ width: `${Math.max(share, 2)}%` }}
                />
              </div>
            </li>
          );
        },
      )}
    </ul>
  );
}
