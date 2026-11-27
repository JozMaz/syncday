import type { ChartPoint } from './buckets';

/** The same numbers as the chart, newest first. */
export function ChartTable({ points, format }: { points: ChartPoint[]; format: (value: number) => string }) {
  return (
    <div className="max-h-52 overflow-y-auto">
      <table className="w-full text-sm">
        <tbody>
          {[...points].reverse().map((point) => (
            <tr key={point.title} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
              <td className="py-1.5 text-zinc-500 dark:text-zinc-400">{point.title}</td>
              <td className="py-1.5 text-right font-medium tabular-nums">{format(point.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
