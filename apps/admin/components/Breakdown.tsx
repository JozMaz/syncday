import { Card } from './Card';

interface Props {
  title: string;
  values: Record<string, number>;
  labels?: Record<string, string>;
}

/** A small tally, largest first, e.g. how people sign in. */
export function Breakdown({ title, values, labels = {} }: Props) {
  const rows = Object.entries(values).sort(([, a], [, b]) => b - a);

  return (
    <Card title={title}>
      <div className="flex flex-col gap-1.5 text-sm">
        {rows.length === 0 ? <span className="text-zinc-400">Zatím nic</span> : null}
        {rows.map(([key, count]) => (
          <div key={key} className="flex justify-between gap-3">
            <span>{labels[key] ?? key}</span>
            <span className="text-zinc-500 tabular-nums dark:text-zinc-400">{count}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
