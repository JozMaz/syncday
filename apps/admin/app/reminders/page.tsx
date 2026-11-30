'use client';

import { PageTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { ReminderTextsEditor } from '@/components/reminders/ReminderTextsEditor';
import { useEventReminderTexts } from '@/lib/api/queries';

export default function RemindersPage() {
  const { data, isLoading, error } = useEventReminderTexts();

  return (
    <>
      <PageTitle>Připomínky událostí</PageTitle>
      <p className="-mt-3 mb-5 max-w-2xl text-sm text-zinc-500">
        Texty upozornění, která přijdou před událostí, třeba 10 minut před posilovnou. Slova ve složených závorkách
        appka nahradí skutečnými údaji. Prázdné pole znamená výchozí text appky. Změny se do telefonu dostanou, když si
        appku otevře.
      </p>
      <QueryState loading={isLoading} error={error} />
      {data ? <ReminderTextsEditor initial={data} /> : null}
    </>
  );
}
