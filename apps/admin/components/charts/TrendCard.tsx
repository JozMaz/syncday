'use client';

import { useState } from 'react';
import { Card } from '../Card';
import type { IconName } from '../icons';
import { Icon } from '../icons';
import { Segmented } from '../Segmented';
import { BarChart } from './BarChart';
import type { ChartPoint } from './buckets';
import { ChartTable } from './ChartTable';
import { LineChart } from './LineChart';
import { formatValue } from './scale';

export interface Metric {
  key: string;
  /** On its tab, e.g. "Registrace". */
  label: string;
  /** The headline above the chart, e.g. "42 za 30 dní". */
  summary: string;
  points: ChartPoint[];
  kind?: 'bar' | 'line';
  format?: (value: number) => string;
  note?: string;
}

/** One chart with a tab per measure, rather than a wall of charts. */
export function TrendCard({ title, icon, metrics, className = '' }: { title: string; icon: IconName; metrics: Metric[]; className?: string }) {
  const [picked, setPicked] = useState(metrics[0]?.key ?? '');
  const [asTable, setAsTable] = useState(false);
  const metric = metrics.find((m) => m.key === picked) ?? metrics[0];
  if (!metric) return null;

  const Chart = metric.kind === 'line' ? LineChart : BarChart;
  const format = metric.format ?? formatValue;

  return (
    <Card
      title={title}
      icon={icon}
      className={`flex flex-col ${className}`}
      action={
        <button
          type="button"
          onClick={() => setAsTable((shown) => !shown)}
          aria-pressed={asTable}
          title={asTable ? 'Zobrazit graf' : 'Zobrazit tabulku'}
          className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-900/[0.05] hover:text-zinc-700 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200"
        >
          <Icon name={asTable ? 'chart' : 'table'} />
        </button>
      }
    >
      {metrics.length > 1 ? (
        <div className="mb-5">
          <Segmented
            label={title}
            size="sm"
            options={metrics.map((m) => ({ value: m.key, label: m.label }))}
            value={metric.key}
            onChange={setPicked}
          />
        </div>
      ) : null}
      <div key={metric.key} className="flex flex-1 animate-fade flex-col">
        <div className="mb-5 text-2xl font-semibold tracking-tight tabular-nums">{metric.summary}</div>
        {asTable ? (
          <ChartTable points={metric.points} format={format} />
        ) : (
          <div className="flex flex-1 flex-col">
            <Chart points={metric.points} format={format} label={metric.label} />
          </div>
        )}
        {metric.note ? <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">{metric.note}</p> : null}
      </div>
    </Card>
  );
}
