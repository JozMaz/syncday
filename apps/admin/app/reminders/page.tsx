'use client';

import { PageHeader } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { ReminderTextsEditor } from '@/components/reminders/ReminderTextsEditor';
import { useEventReminderTexts } from '@/lib/api/queries';

export default function RemindersPage() {
  const { data, isLoading, error } = useEventReminderTexts();

  return (
    <>
      <PageHeader
        title="Připomínky událostí"
        subtitle="Texty upozornění, která přijdou před událostí, třeba 10 minut před posilovnou. Slova ve složených závorkách appka nahradí skutečnými údaji. Prázdné pole znamená výchozí text appky. Změny se do telefonu dostanou, když si appku otevře."
      />
      {data ? <ReminderTextsEditor initial={data} /> : <QueryState loading={isLoading} error={error} rows={2} />}
    </>
  );
}
