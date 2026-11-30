'use client';

import { NudgeEditor } from '@/components/nudge/NudgeEditor';
import { PageTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { useEmptyDayNudge } from '@/lib/api/queries';

export default function NotificationsPage() {
  const { data, isLoading, error } = useEmptyDayNudge();

  return (
    <>
      <PageTitle>Ranní připomínka</PageTitle>
      <p className="-mt-3 mb-5 max-w-2xl text-sm text-zinc-500">
        Přijde ráno lidem, kteří mají ten den v Syncday prázdný, ve zvolené dny a čas podle místního času každého z nich.
        Kdo si ji v appce vypne, nedostane ji. Změny se do telefonu dostanou, když si appku otevře.
      </p>
      <QueryState loading={isLoading} error={error} />
      {data ? <NudgeEditor initial={data} /> : null}
    </>
  );
}
