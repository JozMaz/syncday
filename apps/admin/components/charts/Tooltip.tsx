import type { ChartPoint } from './buckets';

/** Above the plot, kept inside it near either edge. */
export function Tooltip({ point, x, format }: { point: ChartPoint; x: number; format: (value: number) => string }) {
  const shift = x < 0.15 ? '0%' : x > 0.85 ? '-100%' : '-50%';

  return (
    <div
      className="pointer-events-none absolute -top-2 z-10 rounded-xl border border-zinc-200/80 bg-white/90 px-3 py-2 whitespace-nowrap shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/90"
      style={{ left: `${x * 100}%`, transform: `translate(${shift}, -100%)` }}
    >
      <div className="font-mono text-sm font-semibold tabular-nums">{format(point.value)}</div>
      <div className="text-xs text-zinc-500 dark:text-zinc-400">{point.title}</div>
    </div>
  );
}
