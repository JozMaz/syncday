import type { GroupInvite } from '@scheduler/core';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { acceptInvite, declineInvite, isLimitError, pendingInvites, useSyncState } from '@/sync';
import { t } from '@/i18n';
import { Column, FormGroup, FormRow, Row, Section, Text } from '@/ui';

/**
 * Invitations addressed to the signed-in account's own address. The share link
 * is the other way in; this is the one that works when the link never arrives.
 */
export function PendingInvites() {
  const [invites, setInvites] = useState<GroupInvite[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const { runNow } = useSyncState();

  const load = useCallback(async () => {
    try {
      const { invites: found } = await pendingInvites();
      setInvites(found);
    } catch {
      setInvites([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const answer = async (invite: GroupInvite, join: boolean) => {
    setBusy(invite.id);
    try {
      await (join ? acceptInvite(invite.id) : declineInvite(invite.id));
      setInvites((current) => current.filter((item) => item.id !== invite.id));
      if (join) await runNow();
    } catch (cause) {
      if (isLimitError(cause)) Alert.alert(t('groups.groupFull'));
    } finally {
      setBusy(null);
    }
  };

  if (invites.length === 0) return null;

  return (
    <Section title={t('groups.invitesTitle')}>
      <Column gap="md">
        {invites.map((invite) => (
          <FormGroup key={invite.id}>
            <Row style={{ paddingHorizontal: 16, paddingTop: 12 }}>
              <Text variant="body">
                {invite.invitedByName
                  ? t('groups.invitedBy', {
                      name: invite.invitedByName,
                      group: invite.groupName,
                    })
                  : t('groups.invitedTo', { group: invite.groupName })}
              </Text>
            </Row>
            <FormRow
              label={t('groups.join')}
              disabled={busy === invite.id}
              onPress={() => void answer(invite, true)}
            />
            <FormRow
              label={t('groups.decline')}
              destructive
              disabled={busy === invite.id}
              onPress={() => void answer(invite, false)}
            />
          </FormGroup>
        ))}
      </Column>
    </Section>
  );
}
