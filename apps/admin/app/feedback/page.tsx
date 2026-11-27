'use client';

import { useState } from 'react';
import { FeedbackCard } from '@/components/feedback/FeedbackCard';
import { PageTitle } from '@/components/PageTitle';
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
      <PageTitle>Zpětná vazba</PageTitle>
      <p className="-mt-3 mb-4 text-sm text-zinc-500">
        Nápady a problémy z Nastavení → Pomozte nám vylepšit Syncday. E-mailem přijde nejvýš 50 zpráv denně, tady jsou
        všechny.
      </p>
      <div className="mb-5">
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
      </div>
      <QueryState loading={isLoading} error={error} />
      {data ? (
        <div className={`flex flex-col gap-3 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
          {data.items.length === 0 ? <p className="text-sm text-zinc-500">Nic tu není.</p> : null}
          {data.items.map((item) => (
            <FeedbackCard key={item.id} item={item} />
          ))}
        </div>
      ) : null}
    </>
  );
}
