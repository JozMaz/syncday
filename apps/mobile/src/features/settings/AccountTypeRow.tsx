import { ACCOUNT_PROFILES } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { TYPE_COPY } from '@/features/onboarding/accountTypeCopy';
import { t } from '@/i18n';
import { useSession } from '@/sync';
import { useTheme } from '@/theme';
import { FormGroup, FormRow, Icon } from '@/ui';

export function AccountTypeRow() {
  const theme = useTheme();
  const router = useRouter();
  const type = useSession().account?.accountType ?? 'personal';

  return (
    <FormGroup>
      <FormRow
        label={t('accountType.setting')}
        detail={t(TYPE_COPY[type].title)}
        onPress={() => router.push('/account-type')}
        showChevron
      >
        <Icon name={ACCOUNT_PROFILES[type].symbol} size={15} tint={theme.ramp(ACCOUNT_PROFILES[type].color).base} />
      </FormRow>
    </FormGroup>
  );
}
