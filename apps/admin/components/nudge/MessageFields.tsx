import { Button } from '@/components/Button';
import { Input, Textarea } from '@/components/Input';
import type { NudgeLanguage, NudgeMessage } from '@/lib/api/types';
import { NotificationPreview } from './NotificationPreview';

export const MAX_TITLE = 80;
export const MAX_BODY = 240;

/** One message in one language; a translation left empty shows the English one. */
export function MessageFields({
  index,
  day,
  message,
  language,
  onChange,
  onRemove,
}: {
  index: number;
  /** The day it goes out on, when every chosen day has exactly one. */
  day: string | null;
  message: NudgeMessage;
  language: NudgeLanguage;
  onChange: (message: NudgeMessage) => void;
  onRemove: (() => void) | null;
}) {
  const fallback = language === 'en' ? null : message;
  const set = (field: 'title' | 'body', value: string) =>
    onChange({ ...message, [field]: { ...message[field], [language]: value } });
  const shown = (field: 'title' | 'body') => message[field][language] || message[field].en;

  return (
    <div className="grid items-start gap-4 md:grid-cols-[1fr_280px]">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
            Zpráva {index + 1}
            {day ? ` · ${day}` : ''}
          </span>
          {onRemove ? (
            <Button variant="danger" onClick={onRemove} className="px-2.5 py-1 text-xs">
              Odebrat
            </Button>
          ) : null}
        </div>
        <Input
          value={message.title[language]}
          maxLength={MAX_TITLE}
          placeholder={fallback ? `Prázdné = anglicky: ${message.title.en}` : 'Titulek, třeba Dobré ráno ☀️'}
          onChange={(event) => set('title', event.target.value)}
        />
        <Textarea
          value={message.body[language]}
          maxLength={MAX_BODY}
          rows={3}
          placeholder={fallback ? `Prázdné = anglicky: ${message.body.en}` : 'Text zprávy'}
          onChange={(event) => set('body', event.target.value)}
        />
        <span className="text-right text-xs text-zinc-400">
          {message.title[language].length}/{MAX_TITLE} · {message.body[language].length}/{MAX_BODY}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400">Náhled</span>
        <NotificationPreview title={shown('title')} body={shown('body')} />
      </div>
    </div>
  );
}
