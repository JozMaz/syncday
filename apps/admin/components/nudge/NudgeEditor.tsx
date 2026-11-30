'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Segmented } from '@/components/Segmented';
import { useSaveEmptyDayNudge } from '@/lib/api/queries';
import type { EmptyDayNudge, NudgeLanguage, NudgeMessage } from '@/lib/api/types';
import { MessageFields } from './MessageFields';
import { ScheduleFields } from './ScheduleFields';

const MAX_MESSAGES = 10;
const LANGUAGES: { value: NudgeLanguage; label: string }[] = [
  { value: 'cs', label: 'Čeština' },
  { value: 'en', label: 'English' },
  { value: 'pl', label: 'Polski' },
];
const BLANK = { cs: '', en: '', pl: '' };

const isComplete = (message: NudgeMessage) => message.title.en.trim() !== '' && message.body.en.trim() !== '';

export function NudgeEditor({ initial }: { initial: EmptyDayNudge }) {
  const [draft, setDraft] = useState(initial);
  const [language, setLanguage] = useState<NudgeLanguage>('cs');
  const save = useSaveEmptyDayNudge();

  const change = (part: Partial<EmptyDayNudge>) => {
    save.reset();
    setDraft((current) => ({ ...current, ...part }));
  };
  const setMessage = (index: number, message: NudgeMessage) =>
    change({ messages: draft.messages.map((current, i) => (i === index ? message : current)) });

  const missingEnglish = !draft.messages.every(isComplete);
  const valid = !missingEnglish && (!draft.enabled || draft.weekdays !== 0);

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <Card title="Kdy">
        <ScheduleFields value={draft} onChange={change} />
      </Card>
      <Card title="Zprávy (každý den další v pořadí)">
        <div className="mb-4">
          <Segmented label="Jazyk" options={LANGUAGES} value={language} onChange={setLanguage} />
        </div>
        <div className="flex flex-col gap-6">
          {draft.messages.map((message, index) => (
            <MessageFields
              key={index}
              index={index}
              message={message}
              language={language}
              onChange={(next) => setMessage(index, next)}
              onRemove={
                draft.messages.length > 1
                  ? () => change({ messages: draft.messages.filter((_, i) => i !== index) })
                  : null
              }
            />
          ))}
        </div>
        {draft.messages.length < MAX_MESSAGES ? (
          <Button
            className="mt-5"
            onClick={() => change({ messages: [...draft.messages, { title: { ...BLANK }, body: { ...BLANK } }] })}
          >
            Přidat zprávu
          </Button>
        ) : null}
      </Card>
      <div className="flex items-center gap-3">
        <Button variant="primary" disabled={!valid || save.isPending} onClick={() => save.mutate(draft)}>
          {save.isPending ? 'Ukládám…' : 'Uložit'}
        </Button>
        {save.isSuccess ? <span className="text-sm text-green-600">Uloženo. Telefony si to vezmou při dalším otevření appky.</span> : null}
        {save.error ? <span className="text-sm text-red-600">{save.error.message}</span> : null}
        {missingEnglish ? (
          <span className="text-sm text-zinc-500">Každá zpráva potřebuje anglický titulek i text.</span>
        ) : null}
      </div>
    </div>
  );
}
