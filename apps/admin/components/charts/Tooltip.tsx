import type { ChartPoint } from './buckets';

/** Above the plot, kept inside it near either edge. */
export function Tooltip({ point, x, format }: { point: ChartPoint; x: number; format: (value: number) => string }) {
  const shift = x < 0.15 ? '0%' : x > 0.85 ? '-100%' : '-50%';

  return (
    <div
      className="pointer-events-none absolute -top-2 z-10 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 whitespace-nowrap shadow-sm dark:border-zinc-700 dark:bg-zinc-800"
      style={{ left: `${x * 100}%`, transform: `translate(${shift}, -100%)` }}
    >
      <div className="text-sm font-semibold">{format(point.value)}</div>
      <div className="text-xs text-zinc-500 dark:text-zinc-400">{point.title}</div>
    </div>
  );
}
