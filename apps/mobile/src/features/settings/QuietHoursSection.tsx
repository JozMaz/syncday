import { Switch } from 'react-native';
import { updateSettings } from '@/db';
import { useSettings } from '@/hooks';
import { t } from '@/i18n';
import { FormGroup, FormRow, Section, TimeField } from '@/ui';

export function QuietHoursSection() {
  const { quietHours } = useSettings();

  return (
    <Section title={t('settings.notifications')} footer={t('settings.quietHoursFooter')}>
      <FormGroup>
        <FormRow label={t('settings.quietHours')}>
          <Switch
            value={quietHours.enabled}
            onValueChange={(quietHoursEnabled) => void updateSettings({ quietHoursEnabled })}
          />
        </FormRow>
        {quietHours.enabled ? (
          <TimeField
            label={t('habits.from')}
            value={quietHours.fromMinute}
            onChange={(quietHoursFrom) => void updateSettings({ quietHoursFrom })}
          />
        ) : null}
        {quietHours.enabled ? (
          <TimeField
            label={t('habits.until')}
            value={quietHours.toMinute}
            onChange={(quietHoursTo) => void updateSettings({ quietHoursTo })}
          />
        ) : null}
      </FormGroup>
    </Section>
  );
}
