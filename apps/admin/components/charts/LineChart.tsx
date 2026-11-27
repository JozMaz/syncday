import type { ChartProps } from './buckets';
import { Plot } from './Plot';

/** No fill under the line: its axis hugs the data instead of starting at zero. */
export function LineChart({ points, format, label }: ChartProps) {
  const count = points.length;

  return (
    <Plot points={points} format={format} label={label} kind="line">
      {({ y, hovered }) => {
        const xy = points.map((point, index) => [((index + 0.5) / count) * 100, 100 - y(point.value)]);
        const line = xy.map(([px, py], index) => `${index ? 'L' : 'M'}${px},${py}`).join(' ');
        const marker = hovered ?? count - 1;

        return (
          <>
            <svg
              aria-hidden="true"
              className="absolute inset-0 h-full w-full overflow-visible"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <path
                d={line}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-accent dark:stroke-accent-dark"
              />
            </svg>
            {hovered !== null ? (
              <div className="absolute inset-y-0 w-px bg-zinc-300 dark:bg-zinc-600" style={{ left: `${xy[hovered]![0]}%` }} />
            ) : null}
            <span
              className="absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-accent ring-2 ring-white dark:bg-accent-dark dark:ring-zinc-900"
              style={{ left: `${xy[marker]![0]}%`, bottom: `${y(points[marker]!.value)}%` }}
            />
          </>
        );
      }}
    </Plot>
  );
}
