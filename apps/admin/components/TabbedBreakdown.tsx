'use client';

import { useState, type ReactNode } from 'react';
import { Breakdown } from './Breakdown';
import { Card } from './Card';
import type { IconName } from './icons';
import { Segmented } from './Segmented';

interface Tab {
  key: string;
  label: string;
  values: Record<string, number>;
  labels?: Record<string, string> | ((key: string) => string);
}

/** A few tallies of the same people, one shown at a time. */
export function TabbedBreakdown({ title, icon, tabs, note }: { title: string; icon: IconName; tabs: Tab[]; note?: ReactNode }) {
  const [picked, setPicked] = useState(tabs[0]?.key ?? '');
  const tab = tabs.find((t) => t.key === picked) ?? tabs[0];
  if (!tab) return null;

  return (
    <Card
      title={title}
      icon={icon}
      action={
        tabs.length > 1 ? (
          <Segmented label={title} size="sm" options={tabs.map((t) => ({ value: t.key, label: t.label }))} value={tab.key} onChange={setPicked} />
        ) : undefined
      }
    >
      <div key={tab.key} className="animate-fade">
        <Breakdown values={tab.values} labels={tab.labels} label={`${title}: ${tab.label}`} />
      </div>
      {note ? <p className="mt-4 text-xs text-zinc-400 dark:text-zinc-500">{note}</p> : null}
    </Card>
  );
}
