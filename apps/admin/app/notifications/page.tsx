'use client';

import { NudgeEditor } from '@/components/nudge/NudgeEditor';
import { PageHeader } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { useEmptyDayNudge } from '@/lib/api/queries';

export default function NotificationsPage() {
  const { data, isLoading, error } = useEmptyDayNudge();

  return (
    <>
      <PageHeader
        title="Ranní připomínka"
        subtitle="Přijde ráno lidem, kteří mají ten den v Syncday prázdný, ve zvolené dny a čas podle místního času každého z nich. Kdo si ji v appce vypne, nedostane ji. Změny se do telefonu dostanou, když si appku otevře."
      />
      {data ? <NudgeEditor initial={data} /> : <QueryState loading={isLoading} error={error} rows={2} />}
    </>
  );
}
