import { Card } from './Card';

interface Props {
  title: string;
  values: Record<string, number>;
  labels?: Record<string, string>;
}

/** A small tally, largest first, each row with its share of the whole. */
export function Breakdown({ title, values, labels = {} }: Props) {
  const rows = Object.entries(values).sort(([, a], [, b]) => b - a);
  const total = rows.reduce((sum, [, count]) => sum + count, 0);

  return (
    <Card title={title}>
      <div className="flex flex-col gap-2.5 text-sm">
        {rows.length === 0 ? <span className="text-zinc-400">Zatím nic</span> : null}
        {rows.map(([key, count]) => {
          const share = total ? Math.round((count / total) * 100) : 0;
          return (
            <div key={key}>
              <div className="flex justify-between gap-3">
                <span>{labels[key] ?? key}</span>
                <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
                  {count} · {share} %
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div className="h-full rounded-full bg-accent dark:bg-accent-dark" style={{ width: `${share}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
