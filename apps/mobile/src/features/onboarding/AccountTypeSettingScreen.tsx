import type { AccountType } from '@scheduler/core';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';
import { updateProfile, useSession } from '@/sync';
import { AccountTypeStep } from './AccountTypeStep';

/** The same choice as onboarding, reachable from Settings. Changing it removes nothing. */
export function AccountTypeSettingScreen() {
  const router = useRouter();
  const { account, adopt } = useSession();
  const [type, setType] = useState<AccountType>(account?.accountType ?? 'personal');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      adopt(await updateProfile({ accountType: type }));
      router.back();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          unstable_headerLeftItems: () => [
            headerButton({ label: t('common.close'), sf: 'xmark', onPress: () => router.back() }),
          ],
        }}
      />
      <AccountTypeStep
        value={type}
        onChange={setType}
        busy={busy}
        inSheet
        onContinue={() => void save()}
      />
    </>
  );
}
