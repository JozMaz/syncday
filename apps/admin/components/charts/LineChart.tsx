import { useId } from 'react';
import type { ChartProps } from './buckets';
import { Plot } from './Plot';
import { smoothPath } from './smooth';

/** A smooth line over a soft fill; its axis hugs the data instead of starting at zero. */
export function LineChart({ points, format, label }: ChartProps) {
  const id = useId();
  const count = points.length;

  return (
    <Plot points={points} format={format} label={label} kind="line">
      {({ y, hovered }) => {
        const xy = points.map((point, index) => [((index + 0.5) / count) * 100, 100 - y(point.value)] as const);
        const line = smoothPath(xy);
        const marker = hovered ?? count - 1;
        const first = xy[0]?.[0] ?? 0;
        const last = xy.at(-1)?.[0] ?? 100;

        return (
          <>
            <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${id}-line`} x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#4a7dff" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <path d={`${line} L${last},100 L${first},100 Z`} fill={`url(#${id}-fill)`} />
              <path
                d={line}
                fill="none"
                stroke={`url(#${id}-line)`}
                strokeWidth={2.25}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {hovered !== null ? (
              <div
                className="absolute inset-y-0 w-px bg-linear-to-b from-transparent via-zinc-300 to-transparent dark:via-zinc-600"
                style={{ left: `${xy[hovered]![0]}%` }}
              />
            ) : null}
            <span
              className="absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_4px_rgb(47_107_255/0.18),0_0_16px_rgb(47_107_255/0.6)] ring-2 ring-white transition-[left,bottom] duration-150 dark:bg-accent-dark dark:ring-zinc-900"
              style={{ left: `${xy[marker]![0]}%`, bottom: `${y(points[marker]!.value)}%` }}
            />
          </>
        );
      }}
    </Plot>
  );
}
