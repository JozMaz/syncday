'use client';

import { useState } from 'react';
import { Composition } from '@/components/overview/Composition';
import { Headline } from '@/components/overview/Headline';
import { Insights } from '@/components/overview/Insights';
import { Journey } from '@/components/overview/Journey';
import { LiveNow } from '@/components/overview/LiveNow';
import { Revenue } from '@/components/overview/Revenue';
import { Trends } from '@/components/overview/Trends';
import { UsageCard } from '@/components/overview/UsageCard';
import { PageHeader, SectionTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { RangePicker } from '@/components/RangePicker';
import { formatDateTime, isOnline } from '@/lib/api/format';
import { useRecentUsers, useStats } from '@/lib/api/queries';
import type { StatRange } from '@/lib/api/types';
import { insights } from '@/lib/insights';

function greeting(hour: number) {
  if (hour < 5) return 'Dobrou noc';
  if (hour < 10) return 'Dobré ráno';
  if (hour < 18) return 'Dobrý den';
  return 'Dobrý večer';
}

export default function OverviewPage() {
  const [days, setDays] = useState<StatRange>(30);
  const { data, isLoading, error, isPlaceholderData, dataUpdatedAt } = useStats(days);
  const recent = useRecentUsers();
  const online = recent.data ? recent.data.users.filter((user) => isOnline(user.lastSeenAt)).length : null;

  return (
    <>
      <PageHeader
        eyebrow={data ? greeting(new Date().getHours()) : undefined}
        title="Přehled"
        subtitle={data ? `Stav k ${formatDateTime(new Date(dataUpdatedAt).toISOString())}` : undefined}
        actions={<RangePicker value={days} onChange={setDays} />}
      />
      {data ? null : <QueryState loading={isLoading} error={error} rows={4} />}
      {data ? (
        <div className={`flex flex-col gap-4 transition-opacity duration-300 ${isPlaceholderData ? 'opacity-60' : ''}`}>
          <Insights items={insights(data, online)} />
          <Headline stats={data} />
          <div className="grid gap-4 lg:grid-cols-3">
            <Trends stats={data} className="lg:col-span-2" />
            <LiveNow />
          </div>

          <SectionTitle className="mt-5">Peníze</SectionTitle>
          <Revenue stats={data} />

          <SectionTitle className="mt-5">Lidé a používání</SectionTitle>
          <div className="grid gap-4 lg:grid-cols-3">
            <Journey stats={data} className="lg:col-span-2" />
            <UsageCard stats={data} />
          </div>
          <Composition stats={data} />
        </div>
      ) : null}
    </>
  );
}
