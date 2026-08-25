import type { ChecklistDraft } from '@scheduler/core';
import { FormGroup } from '@/ui';
import { ChecklistAddRow } from './ChecklistAddRow';
import { ChecklistRow } from './ChecklistRow';

interface Props {
  items: ChecklistDraft[];
  onChange: (items: ChecklistDraft[]) => void;
}

/**
 * The list while an event is being edited. Lines live in form state until Save,
 * so Cancel leaves nothing behind — and a brand new event can have a list before
 * it has an id. Ticking belongs to a day, so it happens in the detail instead.
 */
export function DraftChecklist({ items, onChange }: Props) {
  const replace = (index: number, text: string) =>
    onChange(items.map((item, at) => (at === index ? { ...item, text } : item)));

  const remove = (index: number) => onChange(items.filter((_, at) => at !== index));

  return (
    <FormGroup>
      {items.map((item, index) => (
        <ChecklistRow
          key={item.id ?? `draft-${index}`}
          text={item.text}
          done={false}
          onRename={(text) => replace(index, text)}
          onRemove={() => remove(index)}
        />
      ))}

      <ChecklistAddRow onAdd={(text) => onChange([...items, { id: null, text }])} />
    </FormGroup>
  );
}
