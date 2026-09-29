import type { HabitDraft } from '@scheduler/core';
import { Switch } from 'react-native';
import { t } from '@/i18n';
import { FormBlock, FormGroup, FormRow, Section, Segmented, TimeField } from '@/ui';

const INTERVALS = [30, 60, 90, 120, 180];
const DEFAULT_INTERVAL = 90;

const label = (minutes: number) => (minutes < 60 ? `${minutes}m` : `${minutes / 60}h`);

interface Props {
  draft: HabitDraft;
  onChange: (changes: Partial<HabitDraft>) => void;
}

export function HabitReminderFields({ draft, onChange }: Props) {
  const on = draft.remindEveryMin !== null;

  return (
    <Section title={t('habits.reminders')} footer={t('habits.remindersFooter')}>
      <FormGroup>
        <FormRow label={t('habits.remind')}>
          <Switch
            value={on}
            onValueChange={(enabled) =>
              onChange({ remindEveryMin: enabled ? DEFAULT_INTERVAL : null })
            }
          />
        </FormRow>
        {on ? (
          <FormBlock title={t('habits.every')}>
            <Segmented
              options={INTERVALS.map((value) => ({ value: String(value), label: label(value) }))}
              value={String(draft.remindEveryMin)}
              onChange={(value) => onChange({ remindEveryMin: Number(value) })}
            />
          </FormBlock>
        ) : null}
        {on ? (
          <TimeField label={t('habits.from')} value={draft.windowFrom} onChange={(windowFrom) => onChange({ windowFrom })} />
        ) : null}
        {on ? (
          <TimeField label={t('habits.until')} value={draft.windowTo} onChange={(windowTo) => onChange({ windowTo })} />
        ) : null}
      </FormGroup>
    </Section>
  );
}
