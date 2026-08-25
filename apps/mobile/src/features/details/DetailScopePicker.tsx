import type { DetailScope } from '@scheduler/core';
import { FormBlock, FormGroup, Section, Segmented } from '@/ui';

interface Props {
  value: DetailScope;
  dateLabel: string | null;
  onChange: (scope: DetailScope) => void;
}

const OPTIONS = [
  { value: 'series' as const, label: 'Every repeat' },
  { value: 'day' as const, label: 'This day only' },
];

function footerFor(scope: DetailScope, dateLabel: string | null): string {
  if (scope === 'series') {
    return 'One note and one checklist for the whole series. Items are ticked off again on each repeat.';
  }
  return dateLabel
    ? `Kept for ${dateLabel} alone. Every other repeat starts blank.`
    : 'Kept for one day alone. Every other repeat starts blank.';
}

/**
 * The one switch that governs both the note and the checklist. Keeping them on
 * a single scope means a day can never end up with its own list under a shared
 * note, which reads as a bug rather than a feature.
 */
export function DetailScopePicker({ value, dateLabel, onChange }: Props) {
  return (
    <Section title="Notes & checklist apply to" footer={footerFor(value, dateLabel)}>
      <FormGroup>
        <FormBlock>
          <Segmented options={OPTIONS} value={value} onChange={onChange} />
        </FormBlock>
      </FormGroup>
    </Section>
  );
}
