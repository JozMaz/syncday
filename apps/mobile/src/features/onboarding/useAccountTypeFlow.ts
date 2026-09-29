import { ACCOUNT_PROFILES, type AccountType } from '@scheduler/core';
import { kv } from '@/storage/kv';
import { useState } from 'react';
import { createGroupSetup, DEFAULT_POLICY } from '@/features/groups/new/groupKinds';
import { PENDING_PAYWALL_KEY } from '@/features/premium';
import { t } from '@/i18n';
import {
  isLimitError,
  updateProfile,
  useSession,
  type Account,
} from '@/sync';

export type FlowStep = 'type' | 'group' | 'pro';

/**
 * The type is saved on the server as soon as it is chosen, but the account is
 * only handed to the app at the very end, so the gate stays up until the last
 * step is through.
 */
export function useAccountTypeFlow() {
  const { account, adopt } = useSession();
  const [type, setType] = useState<AccountType>(account?.accountType ?? 'personal');
  const [step, setStep] = useState<FlowStep>('type');
  const [saved, setSaved] = useState<Account | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(
        isLimitError(cause)
          ? t('groups.limitReached')
          : cause instanceof Error
            ? cause.message
            : String(cause),
      );
    } finally {
      setBusy(false);
    }
  };

  const chooseType = () =>
    attempt(async () => {
      setSaved(await updateProfile({ accountType: type }));
      setStep(ACCOUNT_PROFILES[type].createsGroup ? 'group' : 'pro');
    });

  const createWithInvites = (name: string, emails: string[], practice: boolean) =>
    attempt(async () => {
      await createGroupSetup({ name, policy: DEFAULT_POLICY[type], emails, practice });
      setStep('pro');
    });

  const finish = (openPaywall: boolean) => {
    if (openPaywall) kv.set(PENDING_PAYWALL_KEY, type);
    if (saved) adopt(saved);
  };

  return {
    type,
    setType,
    step,
    busy,
    error,
    chooseType,
    createWithInvites,
    skipGroup: () => setStep('pro'),
    finish,
  };
}

