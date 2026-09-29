import { inviteMessage, isEmail, type GroupInvite } from '@scheduler/core';
import { useState } from 'react';
import { Alert, Share, TextInput } from 'react-native';
import { t } from '@/i18n';
import { ROW_HEIGHT, useTheme } from '@/theme';
import { FormGroup, FormRow, Icon, ProBadge, Row, Section } from '@/ui';
import type { CreatedInvite } from '@/sync';

interface Props {
  groupName: string;
  invites: GroupInvite[];
  busy: boolean;
  onInvite: (email: string) => Promise<CreatedInvite | null>;
  onCancel: (inviteId: string) => void;
  seats: { used: number; max: number; full: boolean };
  onFull: () => void;
}

function AddRow({ busy, onSubmit }: { busy: boolean; onSubmit: (email: string) => void }) {
  const theme = useTheme();
  const [draft, setDraft] = useState('');

  const commit = () => {
    const email = draft.trim();
    if (!isEmail(email)) return;
    onSubmit(email);
    setDraft('');
  };

  return (
    <Row
      gap="md"
      align="center"
      style={{
        minHeight: ROW_HEIGHT,
        paddingHorizontal: theme.spacing.lg,
        opacity: busy ? 0.4 : 1,
      }}
    >
      <Icon name="envelope" size={20} tint={theme.color.accent} />
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={commit}
        placeholder={t('groups.invitePlaceholder')}
        placeholderTextColor={theme.color.textTertiary}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        returnKeyType="send"
        editable={!busy}
        style={{ ...theme.type.body, flex: 1, color: theme.color.text }}
      />
    </Row>
  );
}

/**
 * Creating the invitation and handing the link to the share sheet are one step:
 * with no mail provider configured the link is the only way it reaches anyone,
 * so it must never be created and then left sitting on the server.
 */
export function InviteField({ groupName, invites, busy, onInvite, onCancel, seats, onFull }: Props) {
  const send = async (email: string) => {
    const created = await onInvite(email);
    if (!created) return;

    await Share.share({
      message: inviteMessage(created.groupName, created.link, created.invitedByName),
    }).catch(() => undefined);
  };

  const confirmCancel = (invite: GroupInvite) =>
    Alert.alert(t('groups.cancelInviteTitle', { email: invite.email }), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('groups.cancelInvite'),
        style: 'destructive',
        onPress: () => onCancel(invite.id),
      },
    ]);

  return (
    <Section
      title={t('groups.inviteTitle')}
      footer={`${t('groups.seats', { used: seats.used, max: seats.max })} · ${t('groups.inviteFooter')}`}
    >
      <FormGroup>
        {invites.map((invite) => (
          <FormRow
            key={invite.id}
            label={invite.email}
            detail={t('groups.invitePending')}
            onPress={() => confirmCancel(invite)}
          />
        ))}
        {seats.full ? (
          <FormRow label={t('groups.seatsFull')} onPress={onFull} showChevron>
            <ProBadge />
          </FormRow>
        ) : (
          <AddRow busy={busy} onSubmit={(email) => void send(email)} />
        )}
      </FormGroup>
    </Section>
  );
}
