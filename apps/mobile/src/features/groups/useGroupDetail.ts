import { EVENT_POLICIES, type EventPolicy, type GroupInvite } from '@scheduler/core';
import { useCallback, useEffect, useState } from 'react';
import { usePaywall } from '@/features/premium';
import { forgetGroup } from '@/db';
import { useGroups, useProfiles } from '@/hooks';
import {
  deleteGroup,
  inviteToGroup,
  isLimitError,
  leaveGroup,
  listGroupInvites,
  removeMember,
  revokeInvite,
  setMemberRole,
  updateGroup,
  useSyncState,
  useViewerId,
  type CreatedInvite,
} from '@/sync';

export { EVENT_POLICIES };
export type { EventPolicy };

export function useGroupDetail(groupId: string) {
  const { byId, members } = useGroups();
  const profiles = useProfiles();
  const viewerId = useViewerId();
  const { runNow } = useSyncState();
  const openPaywall = usePaywall();

  const [invites, setInvites] = useState<GroupInvite[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const summary = byId.get(groupId) ?? null;
  const isOwner = summary?.access.role === 'owner';

  const loadInvites = useCallback(async () => {
    if (!isOwner) return;
    try {
      const { invites: found } = await listGroupInvites(groupId);
      setInvites(found);
    } catch {
      setInvites([]);
    }
  }, [groupId, isOwner]);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  /** Every mutation is server-side, so the mirror is refreshed straight after. */
  const run = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T | null> => {
      setBusy(true);
      setError(null);
      try {
        const result = await action();
        await runNow();
        return result;
      } catch (cause) {
        if (isLimitError(cause)) openPaywall('largeGroups');
        else setError(cause instanceof Error ? cause.message : String(cause));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [runNow, openPaywall],
  );

  /**
   * Deleting or leaving ends with the group gone from this device at once;
   * the sync round that confirms it runs behind. Resolves to an error message
   * for the caller to show, or null when it worked.
   */
  const exit = useCallback(
    async (action: () => Promise<unknown>): Promise<string | null> => {
      setBusy(true);
      setError(null);
      try {
        await action();
        await forgetGroup(groupId);
        void runNow();
        return null;
      } catch (cause) {
        return cause instanceof Error ? cause.message : String(cause);
      } finally {
        setBusy(false);
      }
    },
    [groupId, runNow],
  );

  return {
    summary,
    isOwner,
    viewerId,
    profiles,
    members: members
      .filter((member) => member.groupId === groupId)
      .sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : 0)),
    invites,
    error,
    busy,
    rename: (name: string) => run(() => updateGroup(groupId, { name })),
    setPolicy: (eventPolicy: EventPolicy) => run(() => updateGroup(groupId, { eventPolicy })),
    promote: (userId: string, role: 'editor' | 'member') =>
      run(() => setMemberRole(groupId, userId, role)),
    remove: (userId: string) => run(() => removeMember(groupId, userId)),
    leave: () => exit(() => leaveGroup(groupId)),
    destroy: () => exit(() => deleteGroup(groupId)),
    invite: (email: string, role: 'editor' | 'member'): Promise<CreatedInvite | null> =>
      run(async () => {
        const created = await inviteToGroup(groupId, email, role);
        await loadInvites();
        return created;
      }),
    cancelInvite: (inviteId: string) =>
      run(async () => {
        await revokeInvite(groupId, inviteId);
        await loadInvites();
      }),
  };
}
