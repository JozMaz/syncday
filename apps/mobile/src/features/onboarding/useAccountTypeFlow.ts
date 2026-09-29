import { ACCOUNT_PROFILES, inviteMessage, todayIn, deviceTimeZone, weekdayMask, type AccountType } from '@scheduler/core';
import { kv } from '@/storage/kv';
import { useState } from 'react';
import { Share } from 'react-native';
import { createActivity, createRule } from '@/db';
import { PENDING_PAYWALL_KEY } from '@/features/premium';
import { t } from '@/i18n';
import {
  createGroup,
  inviteToGroup,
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
      const group = await createGroup(name);
      if (practice) await addWeeklyPractice(group.id);
      for (const email of emails) {
        const invite = await inviteToGroup(group.id, email, 'member');
        await Share.share({
          message: inviteMessage(invite.groupName, invite.link, invite.invitedByName),
        }).catch(() => undefined);
      }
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

/** The club template: practice every Tuesday and Thursday at six, for everyone. */
async function addWeeklyPractice(groupId: string) {
  const activity = await createActivity({
    name: 'Practice',
    symbol: 'figure.run',
    color: 'teal',
    defaultDurationMin: 90,
    groupId,
  });
  if (!activity) return;
  await createRule({
    activityId: activity.id,
    title: null,
    notes: null,
    startMinute: 18 * 60,
    durationMin: 90,
    freq: 'weekly',
    detailScope: 'series',
    interval: 1,
    byWeekday: weekdayMask(2, 4),
    byMonthDay: null,
    startDate: todayIn(deviceTimeZone()),
    untilDate: null,
    priority: 'none',
    assigneeId: null,
    groupId,
  });
}
