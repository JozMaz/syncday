import { Alert } from 'react-native';
import { t } from '@/i18n';
import { useSyncState } from '@/sync';
import { FormGroup, FormRow, Section } from '@/ui';
import { useAccount } from './useAccount';
import { SyncStatusRow } from './SyncStatusRow';

export function AccountSection() {
  const account = useAccount();
  const { outcome, running, runNow } = useSyncState();

  const confirmSignOut = () =>
    Alert.alert(t('account.signOut'), t('account.signOutBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('account.signOut'), style: 'destructive', onPress: () => void account.leave() },
    ]);

  return (
    <Section title={t('account.title')}>
      <FormGroup>
        <SyncStatusRow outcome={outcome} running={running} onRetry={() => void runNow()} />
        <FormRow label={t('account.signOut')} destructive onPress={confirmSignOut} />
      </FormGroup>
    </Section>
  );
}
