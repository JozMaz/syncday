import { Card } from './Card';
import { Delta } from './Delta';

const NUMBER = new Intl.NumberFormat('cs-CZ');

interface Props {
  label: string;
  value: number | string;
  hint?: string;
  /** Compared with the period before, e.g. "oproti předchozím 30 dnům". */
  change?: { current: number; previous: number; against: string };
}

export function StatTile({ label, value, hint, change }: Props) {
  return (
    <Card>
      <div className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className="mt-1 text-3xl font-bold">{typeof value === 'number' ? NUMBER.format(value) : value}</div>
      {change ? <Delta {...change} /> : null}
      {hint ? <div className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{hint}</div> : null}
    </Card>
  );
}

export function TileGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(155px,1fr))] gap-3">{children}</div>;
}
