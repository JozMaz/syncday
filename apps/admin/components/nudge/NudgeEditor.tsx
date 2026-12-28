'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Segmented } from '@/components/Segmented';
import { useSaveEmptyDayNudge } from '@/lib/api/queries';
import type { EmptyDayNudge, NudgeLanguage, NudgeMessage } from '@/lib/api/types';
import { MAX_MESSAGES, blankMessage, dayOf, messagesForDays, pairingNote } from './dayMessages';
import { MessageFields } from './MessageFields';
import { ScheduleFields } from './ScheduleFields';

const LANGUAGES: { value: NudgeLanguage; label: string }[] = [
  { value: 'cs', label: 'Čeština' },
  { value: 'en', label: 'English' },
  { value: 'pl', label: 'Polski' },
];
const isComplete = (message: NudgeMessage) => message.title.en.trim() !== '' && message.body.en.trim() !== '';

export function NudgeEditor({ initial }: { initial: EmptyDayNudge }) {
  const [draft, setDraft] = useState(initial);
  const [language, setLanguage] = useState<NudgeLanguage>('cs');
  const save = useSaveEmptyDayNudge();
  /** Messages of days taken away while editing, ready for the day to come back. */
  const stash = useRef(new Map<number, NudgeMessage>());

  const change = (part: Partial<EmptyDayNudge>) => {
    save.reset();
    const next = { ...draft, ...part };
    if (part.weekdays !== undefined) {
      next.messages = messagesForDays(draft.messages, draft.weekdays, part.weekdays, stash.current);
    }
    setDraft(next);
  };
  const setMessage = (index: number, message: NudgeMessage) =>
    change({ messages: draft.messages.map((current, i) => (i === index ? message : current)) });

  const missingEnglish = !draft.messages.every(isComplete);
  const valid = !missingEnglish && (!draft.enabled || draft.weekdays !== 0);

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <Card title="Kdy" icon="clock">
        <ScheduleFields value={draft} onChange={change} />
      </Card>
      <Card title="Zprávy, každý vybraný den má svou" icon="message">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented label="Jazyk" options={LANGUAGES} value={language} onChange={setLanguage} />
          {pairingNote(draft.messages.length, draft.weekdays) ? (
            <span className="text-sm text-zinc-500">{pairingNote(draft.messages.length, draft.weekdays)}</span>
          ) : null}
        </div>
        <div className="flex flex-col gap-6">
          {draft.messages.map((message, index) => (
            <MessageFields
              key={index}
              index={index}
              day={dayOf(index, draft.messages.length, draft.weekdays)}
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
            onClick={() => change({ messages: [...draft.messages, blankMessage()] })}
          >
            Přidat zprávu
          </Button>
        ) : null}
      </Card>
      <div className="flex items-center gap-3">
        <Button variant="primary" disabled={!valid || save.isPending} onClick={() => save.mutate(draft)}>
          {save.isPending ? 'Ukládám…' : 'Uložit'}
        </Button>
        {save.isSuccess ? <span className="text-sm text-emerald-600 dark:text-emerald-400">Uloženo. Telefony si to vezmou při dalším otevření appky.</span> : null}
        {save.error ? <span className="text-sm text-rose-600 dark:text-rose-400">{save.error.message}</span> : null}
        {missingEnglish ? (
          <span className="text-sm text-zinc-500">Každá zpráva potřebuje anglický titulek i text.</span>
        ) : null}
      </div>
    </div>
  );
}
