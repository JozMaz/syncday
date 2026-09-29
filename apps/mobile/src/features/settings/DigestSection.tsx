import { Switch } from 'react-native';
import { updateSettings } from '@/db';
import { PremiumGate } from '@/features/premium';
import { useSettings } from '@/hooks';
import { syncNotifications } from '@/notifications';
import { t } from '@/i18n';
import { FormGroup, FormRow, Section, TimeField } from '@/ui';

const BRIEFING_DEFAULT = 450;
const REVIEW_DEFAULT = 1260;

type DigestPatch = { briefingMinute?: number | null; reviewMinute?: number | null };

const save = async (patch: DigestPatch, turningOn: boolean) => {
  await updateSettings(patch);
  if (turningOn) await syncNotifications({ requestPermission: true });
};

export function DigestSection() {
  const { briefingMinute, reviewMinute } = useSettings();

  return (
    <Section title={t('planning.digest')} footer={t('planning.digestFooter')}>
      <PremiumGate feature="smartPlanning" label={t('planning.digest')}>
        <FormGroup>
          <FormRow label={t('planning.briefing')}>
            <Switch
              value={briefingMinute !== null}
              onValueChange={(on) =>
                void save({ briefingMinute: on ? BRIEFING_DEFAULT : null }, on)
              }
            />
          </FormRow>
          {briefingMinute !== null ? (
            <TimeField
              label={t('planning.at')}
              value={briefingMinute}
              onChange={(minute) => void save({ briefingMinute: minute }, false)}
            />
          ) : null}
          <FormRow label={t('planning.review')}>
            <Switch
              value={reviewMinute !== null}
              onValueChange={(on) => void save({ reviewMinute: on ? REVIEW_DEFAULT : null }, on)}
            />
          </FormRow>
          {reviewMinute !== null ? (
            <TimeField
              label={t('planning.at')}
              value={reviewMinute}
              onChange={(minute) => void save({ reviewMinute: minute }, false)}
            />
          ) : null}
        </FormGroup>
      </PremiumGate>
    </Section>
  );
}
