'use client';

import { useState } from 'react';
import { FeedbackCard } from '@/components/feedback/FeedbackCard';
import { PageHeader } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { Segmented } from '@/components/Segmented';
import { useFeedback } from '@/lib/api/queries';
import type { FeedbackFilter } from '@/lib/api/types';

export default function FeedbackPage() {
  const [filter, setFilter] = useState<FeedbackFilter>('new');
  const { data, isLoading, error, isPlaceholderData } = useFeedback(filter);
  const counts = data?.counts;

  return (
    <>
      <PageHeader
        title="Zpětná vazba"
        subtitle="Nápady a problémy z Nastavení → Pomozte nám vylepšit Syncday. E-mailem přijde nejvýš 50 zpráv denně, tady jsou všechny."
        actions={
          <Segmented
            label="Stav"
            options={[
              { value: 'new', label: counts ? `Nové (${counts.new})` : 'Nové' },
              { value: 'done', label: counts ? `Vyřízené (${counts.done})` : 'Vyřízené' },
              { value: 'all', label: 'Vše' },
            ]}
            value={filter}
            onChange={setFilter}
          />
        }
      />
      {data ? null : <QueryState loading={isLoading} error={error} />}
      {data ? (
        <div className={`flex max-w-4xl flex-col gap-3 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
          {data.items.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-400">
              {filter === 'new' ? 'Všechno vyřízeno. 🎉' : 'Nic tu není.'}
            </p>
          ) : null}
          {data.items.map((item, index) => (
            <div key={item.id} className="animate-rise" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
              <FeedbackCard item={item} />
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}
