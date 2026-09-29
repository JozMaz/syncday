import { Switch } from 'react-native';
import { updateSettings } from '@/db';
import { useSettings } from '@/hooks';
import { t } from '@/i18n';
import { FormGroup, FormRow, Section, TimeField } from '@/ui';
import { useExactAlarms } from './useExactAlarms';

export function QuietHoursSection() {
  const { quietHours } = useSettings();
  const alarms = useExactAlarms();

  return (
    <Section title={t('settings.notifications')} footer={t('settings.quietHoursFooter')}>
      <FormGroup>
        {alarms.exact ? null : (
          <FormRow
            label={t('settings.exactReminders')}
            detail={t('settings.exactRemindersOff')}
            onPress={alarms.openSettings}
          />
        )}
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
