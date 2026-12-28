'use client';

import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { ChartPoint } from './buckets';
import { Tooltip } from './Tooltip';
import { XLabels } from './XLabels';
import { axisFormatter, niceScale } from './scale';

interface Props {
  points: ChartPoint[];
  format: (value: number) => string;
  label: string;
  /** Bars stand on zero and wash the hovered column; a line hugs its data and draws a crosshair. */
  kind: 'bar' | 'line';
  /** `y` turns a value into percent from the bottom of the plot. */
  children: (scale: { y: (value: number) => number; hovered: number | null }) => ReactNode;
}

const percent = (value: number) => `${value}%`;

/** The axis, the grid and the hover layer every chart shares; the marks come from `children`. */
export function Plot({ points, format, label, kind, children }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const values = points.map((point) => point.value);
  const { min, max, ticks } = niceScale(kind === 'bar' ? 0 : Math.min(...values), Math.max(0, ...values));
  const y = (value: number) => ((value - min) / (max - min)) * 100;
  const axis = axisFormatter(max);
  const count = points.length;

  const indexAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.min(count - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * count)));
  };

  const step = (event: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setHovered((current) => Math.min(count - 1, Math.max(0, (current ?? count) + move)));
  };

  return (
    <div className="grid flex-1 grid-cols-[auto_1fr] grid-rows-[minmax(13rem,1fr)_auto] gap-x-2.5">
      <div className="relative min-w-5">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 translate-y-1/2 font-mono text-[10px] leading-none text-zinc-400 tabular-nums dark:text-zinc-500"
            style={{ bottom: percent(y(tick)) }}
          >
            {axis(tick)}
          </span>
        ))}
      </div>
      <div
        role="group"
        aria-label={`${label}. Šipkami vlevo a vpravo projdeš jednotlivé hodnoty.`}
        tabIndex={0}
        className="relative touch-none rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        onPointerMove={(event) => setHovered(indexAt(event))}
        onPointerDown={(event) => setHovered(indexAt(event))}
        onPointerLeave={() => setHovered(null)}
        onBlur={() => setHovered(null)}
        onKeyDown={step}
      >
        {ticks.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 border-t border-dashed border-zinc-200/70 dark:border-white/[0.06]"
            style={{ bottom: percent(y(tick)) }}
          />
        ))}
        {kind === 'bar' && hovered !== null ? (
          <div
            className="absolute inset-y-0 rounded-md bg-accent/[0.06] dark:bg-white/[0.04]"
            style={{ left: percent((hovered / count) * 100), width: percent(100 / count) }}
          />
        ) : null}
        {children({ y, hovered })}
        {hovered !== null ? <Tooltip point={points[hovered]!} x={(hovered + 0.5) / count} format={format} /> : null}
      </div>
      <div />
      <XLabels points={points} />
    </div>
  );
}
