import { EVENT_POLICIES, policySummary, type EventPolicy } from '@scheduler/core';
import { t } from '@/i18n';
import { FormBlock, FormGroup, Section, Segmented } from '@/ui';

interface Props {
  value: EventPolicy;
  editable: boolean;
  onChange: (policy: EventPolicy) => void;
}

const LABELS: Record<EventPolicy, string> = {
  owner: t('groups.policyOwner'),
  editors: t('groups.policyEditors'),
  everyone: t('groups.policyEveryone'),
};

const OPTIONS = EVENT_POLICIES.map((value) => ({ value, label: LABELS[value] }));

/** Who may add events. Only the owner can move it; everyone else sees the state. */
export function PolicyField({ value, editable, onChange }: Props) {
  return (
    <Section title={t('groups.policyTitle')} footer={policySummary(value)}>
      <FormGroup>
        <FormBlock>
          <Segmented
            options={OPTIONS}
            value={value}
            onChange={editable ? onChange : () => undefined}
          />
        </FormBlock>
      </FormGroup>
    </Section>
  );
}
