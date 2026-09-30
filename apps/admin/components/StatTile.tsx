import { Card } from './Card';

const NUMBER = new Intl.NumberFormat('cs-CZ');

export function StatTile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <Card>
      <div className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className="mt-1 text-3xl font-bold tabular-nums">
        {typeof value === 'number' ? NUMBER.format(value) : value}
      </div>
      {hint ? <div className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{hint}</div> : null}
    </Card>
  );
}

export function TileGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">{children}</div>;
}
