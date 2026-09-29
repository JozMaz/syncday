import { HABIT_UNITS, formatAmount, type HabitDraft, type HabitUnit } from '@scheduler/core';
import { t } from '@/i18n';
import { FormBlock, FormGroup, Section, Segmented } from '@/ui';
import { NumberRow } from './NumberRow';

const WATER_TARGETS = [1500, 2000, 2500, 3000];
const GLASS_SIZES = [150, 200, 250, 330, 500];
const COUNTER_UNITS = HABIT_UNITS.filter((unit) => unit !== 'ml');

const mlOptions = (values: number[]) =>
  values.map((value) => ({ value: String(value), label: formatAmount(value, 'ml') }));

interface Props {
  draft: HabitDraft;
  onChange: (changes: Partial<HabitDraft>) => void;
}

export function HabitGoalFields({ draft, onChange }: Props) {
  if (draft.kind === 'check') return null;

  if (draft.kind === 'water') {
    return (
      <Section title={t('habits.goal')}>
        <FormGroup>
          <FormBlock title={t('habits.dailyGoal')}>
            <Segmented
              options={mlOptions(WATER_TARGETS)}
              value={String(draft.target)}
              onChange={(value) => onChange({ target: Number(value) })}
            />
          </FormBlock>
          <FormBlock title={t('habits.glass')}>
            <Segmented
              options={mlOptions(GLASS_SIZES)}
              value={String(draft.step)}
              onChange={(value) => onChange({ step: Number(value) })}
            />
          </FormBlock>
        </FormGroup>
      </Section>
    );
  }

  return (
    <Section title={t('habits.goal')}>
      <FormGroup>
        <FormBlock title={t('habits.unit')}>
          <Segmented
            options={COUNTER_UNITS.map((unit) => ({ value: unit, label: t(`habits.unit.${unit}`) }))}
            value={draft.unit}
            onChange={(unit: HabitUnit) => onChange({ unit })}
          />
        </FormBlock>
        <NumberRow label={t('habits.dailyGoal')} value={draft.target} onChange={(target) => onChange({ target })} />
        <NumberRow label={t('habits.perTap')} value={draft.step} onChange={(step) => onChange({ step })} />
      </FormGroup>
    </Section>
  );
}
