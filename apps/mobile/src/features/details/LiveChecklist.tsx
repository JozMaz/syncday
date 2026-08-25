import {
  checklistProgress,
  isChecklistItemDone,
  type ChecklistItem,
  type LocalDate,
} from '@scheduler/core';
import {
  addChecklistItem,
  removeChecklistItem,
  renameChecklistItem,
  setChecklistItemDone,
} from '@/db';
import { FormGroup, Section } from '@/ui';
import { ChecklistAddRow } from './ChecklistAddRow';
import { ChecklistRow } from './ChecklistRow';

interface Props {
  ruleId: string;
  scope: LocalDate | null;
  /** The day being looked at, which is what a tick is recorded against. */
  date: LocalDate;
  items: ChecklistItem[];
  editable?: boolean;
}

export function LiveChecklist({ ruleId, scope, date, items, editable = true }: Props) {
  const { done, total } = checklistProgress(items, date);

  return (
    <Section title="Checklist" footer={total > 0 ? `${done} of ${total} done` : undefined}>
      <FormGroup>
        {items.map((item) => {
          const ticked = isChecklistItemDone(item, date);
          return (
            <ChecklistRow
              key={item.id}
              text={item.text}
              done={ticked}
              onToggle={
                editable
                  ? () => void setChecklistItemDone(item.id, ticked ? null : date)
                  : undefined
              }
              onRename={(text) => void renameChecklistItem(item.id, text)}
              onRemove={() => void removeChecklistItem(item.id)}
              editable={editable}
            />
          );
        })}

        {editable ? (
          <ChecklistAddRow onAdd={(text) => void addChecklistItem(ruleId, scope, text, items)} />
        ) : null}
      </FormGroup>
    </Section>
  );
}
