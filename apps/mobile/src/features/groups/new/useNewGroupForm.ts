import { groupLimits, isEmail, type EventPolicy } from '@scheduler/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useEntitlement } from '@/entitlements';
import { usePaywall } from '@/features/premium';
import { isLimitError, useSession, useSyncState } from '@/sync';
import { createGroupSetup, DEFAULT_POLICY, GROUP_KINDS, kindFor, type GroupKind } from './groupKinds';

/** More than a handful of addresses is easier to send from the group once it exists. */
const INLINE_INVITES = 5;

export function useNewGroupForm() {
  const router = useRouter();
  const { account } = useSession();
  const { plan } = useEntitlement();
  const { runNow } = useSyncState();
  const openPaywall = usePaywall();
  // A tile in Settings can ask for a kind; otherwise it follows how the app is used.
  const { kind: asked } = useLocalSearchParams<{ kind?: string }>();
  const initialKind = GROUP_KINDS.find((k) => k === asked) ?? kindFor(account?.accountType);

  const [kind, setKindState] = useState<GroupKind>(initialKind);
  const [name, setName] = useState('');
  const [policy, setPolicy] = useState<EventPolicy>(DEFAULT_POLICY[kind]);
  const [emails, setEmails] = useState<string[]>(['']);
  const [practice, setPractice] = useState(kind === 'group');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxPeople = groupLimits(plan).maxMembers;
  const valid = emails.map((email) => email.trim()).filter(isEmail);

  // A new kind brings its own sensible rules; the person can still change them after.
  const setKind = (next: GroupKind) => {
    setKindState(next);
    setPolicy(DEFAULT_POLICY[next]);
    setPractice(next === 'group');
  };

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const group = await createGroupSetup({
        name: name.trim(),
        policy,
        emails: valid,
        practice: kind === 'group' && practice,
      });
      await runNow();
      router.replace({ pathname: '/group/[id]', params: { id: group.id } });
    } catch (cause) {
      if (isLimitError(cause)) {
        router.back();
        openPaywall('largeGroups');
        return;
      }
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    }
  };

  return {
    kind,
    setKind,
    name,
    setName,
    policy,
    setPolicy,
    emails,
    setEmails,
    valid,
    practice,
    setPractice,
    busy,
    error,
    create,
    canCreate: name.trim().length > 0 && !busy,
    seats: Math.min(INLINE_INVITES, maxPeople - 1),
    maxPeople,
  };
}
