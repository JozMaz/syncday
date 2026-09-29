import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, TextInput } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, FormBlock, FormGroup, FormRow, FormScreen, Section, Text } from '@/ui';
import { InviteField } from './InviteField';
import { MemberRow } from './MemberRow';
import { PolicyField } from './PolicyField';
import { TeamSection } from './TeamSection';
import { GroupNotesSection } from '@/features/club';
import { useGroupDetail } from './useGroupDetail';
import { useGroupLimits } from './useGroupLimits';
import { usePaywall } from '@/features/premium';

function NameField({ value, editable, onCommit }: {
  value: string;
  editable: boolean;
  onCommit: (name: string) => void;
}) {
  const theme = useTheme();
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  return (
    <FormGroup>
      <FormBlock>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onBlur={() => {
            const name = draft.trim();
            if (name && name !== value) onCommit(name);
            else setDraft(value);
          }}
          editable={editable}
          placeholder={t('groups.namePlaceholder')}
          placeholderTextColor={theme.color.textTertiary}
          style={{ ...theme.type.body, color: theme.color.text }}
        />
      </FormBlock>
    </FormGroup>
  );
}

export function GroupScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useGroupDetail(id);
  const theme = useTheme();
  const { seatsFor } = useGroupLimits();
  const openPaywall = usePaywall();

  if (!detail.summary) {
    return (
      <>
        {/* Without a title the header falls back to the route name. */}
        <Stack.Screen options={{ title: t('groups.title') }} />
        <FormScreen>
          <Text variant="body" color="secondary">
            {t('groups.gone')}
          </Text>
        </FormScreen>
      </>
    );
  }

  const { group } = detail.summary;

  const confirmDestructive = (title: string, body: string, action: () => Promise<unknown>) =>
    Alert.alert(title, body, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => void action().then(() => router.back()),
      },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: group.name }} />

      <FormScreen>
        <Column gap="xl">
          <Section title={t('groups.nameTitle')}>
            <NameField value={group.name} editable={detail.isOwner} onCommit={detail.rename} />
          </Section>

          <PolicyField
            value={group.eventPolicy}
            editable={detail.isOwner}
            onChange={detail.setPolicy}
          />

          <GroupNotesSection group={group} />

          <TeamSection group={group} isOwner={detail.isOwner} />

          <Section title={t('groups.membersTitle')}>
            <FormGroup>
              {detail.members.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  profiles={detail.profiles}
                  isSelf={member.userId === detail.viewerId}
                  canManage={detail.isOwner}
                  onSetRole={(role) => void detail.promote(member.userId, role)}
                  onRemove={() => void detail.remove(member.userId)}
                />
              ))}
            </FormGroup>
          </Section>

          {detail.isOwner ? (
            <InviteField
              groupName={group.name}
              invites={detail.invites}
              busy={detail.busy}
              onInvite={(email) => detail.invite(email, 'member')}
              onCancel={(inviteId) => void detail.cancelInvite(inviteId)}
              seats={seatsFor(detail.members.length, detail.invites.length)}
              onFull={() => openPaywall('largeGroups')}
            />
          ) : null}

          {detail.error ? (
            <Text variant="caption" tint={theme.color.danger}>
              {detail.error}
            </Text>
          ) : null}

          <FormGroup>
            {detail.isOwner ? (
              <FormRow
                label={t('groups.delete')}
                destructive
                onPress={() =>
                  confirmDestructive(t('groups.deleteTitle', { name: group.name }), t('groups.deleteBody'), detail.destroy)
                }
              />
            ) : (
              <FormRow
                label={t('groups.leave')}
                destructive
                onPress={() =>
                  confirmDestructive(t('groups.leaveTitle', { name: group.name }), t('groups.leaveBody'), detail.leave)
                }
              />
            )}
          </FormGroup>
        </Column>
      </FormScreen>
    </>
  );
}
