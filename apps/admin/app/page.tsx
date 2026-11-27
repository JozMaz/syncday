'use client';

import { useState } from 'react';
import { Activity } from '@/components/overview/Activity';
import { Composition } from '@/components/overview/Composition';
import { Growth } from '@/components/overview/Growth';
import { Headline } from '@/components/overview/Headline';
import { Journey } from '@/components/overview/Journey';
import { Revenue } from '@/components/overview/Revenue';
import { Usage } from '@/components/overview/Usage';
import { PageTitle, SectionTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { RangePicker } from '@/components/RangePicker';
import { useStats } from '@/lib/api/queries';
import type { StatRange } from '@/lib/api/types';

export default function OverviewPage() {
  const [days, setDays] = useState<StatRange>(30);
  const { data, isLoading, error, isPlaceholderData } = useStats(days);

  return (
    <>
      <PageTitle>Přehled</PageTitle>
      <div className="mb-5">
        <RangePicker value={days} onChange={setDays} />
      </div>
      <QueryState loading={isLoading} error={error} />
      {data ? (
        <div className={`transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
          <Headline stats={data} />

          <SectionTitle>Příjmy (RevenueCat)</SectionTitle>
          <Revenue stats={data} />

          <SectionTitle>Růst</SectionTitle>
          <Growth stats={data} />

          <SectionTitle>Aktivita</SectionTitle>
          <Activity stats={data} />

          <SectionTitle>Cesta uživatele</SectionTitle>
          <Journey stats={data} />

          <SectionTitle>Používání</SectionTitle>
          <Usage stats={data} />

          <SectionTitle>Složení</SectionTitle>
          <Composition stats={data} />
        </div>
      ) : null}
    </>
  );
}
