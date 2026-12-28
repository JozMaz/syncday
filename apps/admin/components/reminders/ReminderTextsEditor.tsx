'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { NotificationPreview } from '@/components/nudge/NotificationPreview';
import { Segmented } from '@/components/Segmented';
import { useSaveEventReminderTexts } from '@/lib/api/queries';
import type { EventReminderTexts, NudgeLanguage, ReminderPart } from '@/lib/api/types';
import { BUILT_IN, MAX_TEMPLATE, PARTS, preview } from './reminderParts';

const LANGUAGES: { value: NudgeLanguage; label: string }[] = [
  { value: 'cs', label: 'Čeština' },
  { value: 'en', label: 'English' },
  { value: 'pl', label: 'Polski' },
];

export function ReminderTextsEditor({ initial }: { initial: EventReminderTexts }) {
  const [draft, setDraft] = useState(initial);
  const [language, setLanguage] = useState<NudgeLanguage>('cs');
  const save = useSaveEventReminderTexts();

  const set = (part: ReminderPart, value: string) => {
    save.reset();
    setDraft((current) => ({ ...current, [part]: { ...current[part], [language]: value } }));
  };
  const shown = preview(draft, language);

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <Card title="Texty" icon="bell" action={<Segmented label="Jazyk" size="sm" options={LANGUAGES} value={language} onChange={setLanguage} />}>
        <div className="grid items-start gap-6 md:grid-cols-[1fr_280px]">
          <div className="flex flex-col gap-4">
            {PARTS.map(({ part, label, help, needs }) => {
              const value = draft[part][language];
              return (
                <label key={part} className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400">{label}</span>
                  <Input
                    value={value}
                    maxLength={MAX_TEMPLATE}
                    placeholder={`Výchozí: ${BUILT_IN[language][part]}`}
                    onChange={(event) => set(part, event.target.value)}
                  />
                  <span className="text-xs text-zinc-400">{help}</span>
                  {value && !value.includes(needs) ? (
                    <span className="text-xs text-amber-600">Chybí {needs}, zpráva bez něj neřekne to podstatné.</span>
                  ) : null}
                </label>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 md:sticky md:top-6">
            <span className="text-[12px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400">Náhled</span>
            <NotificationPreview title={shown.title} body={shown.body} />
          </div>
        </div>
      </Card>
      <div className="flex items-center gap-3">
        <Button variant="primary" disabled={save.isPending} onClick={() => save.mutate(draft)}>
          {save.isPending ? 'Ukládám…' : 'Uložit'}
        </Button>
        {save.isSuccess ? (
          <span className="text-sm text-emerald-600 dark:text-emerald-400">Uloženo. Telefony si to vezmou při dalším otevření appky.</span>
        ) : null}
        {save.error ? <span className="text-sm text-rose-600 dark:text-rose-400">{save.error.message}</span> : null}
      </div>
    </div>
  );
}
