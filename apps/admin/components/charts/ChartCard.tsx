'use client';

import { useState } from 'react';
import { Card } from '../Card';
import { BarChart } from './BarChart';
import type { ChartPoint } from './buckets';
import { ChartTable } from './ChartTable';
import { LineChart } from './LineChart';
import { formatValue } from './scale';

interface Props {
  title: string;
  /** The headline beside the title, e.g. "42 za 30 dní". */
  summary: string;
  points: ChartPoint[];
  kind?: 'bar' | 'line';
  format?: (value: number) => string;
  note?: string;
}

export function ChartCard({ title, summary, points, kind = 'bar', format = formatValue, note }: Props) {
  const [asTable, setAsTable] = useState(false);
  const Chart = kind === 'bar' ? BarChart : LineChart;

  return (
    <Card>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{title}</div>
          <div className="mt-0.5 text-xl font-semibold">{summary}</div>
        </div>
        <button
          type="button"
          onClick={() => setAsTable((shown) => !shown)}
          className="cursor-pointer rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          {asTable ? 'Graf' : 'Tabulka'}
        </button>
      </div>
      {asTable ? <ChartTable points={points} format={format} /> : <Chart points={points} format={format} label={title} />}
      {note ? <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">{note}</p> : null}
    </Card>
  );
}
