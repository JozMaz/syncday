import type { GroupMember } from '@scheduler/core';
import { Alert } from 'react-native';
import type { ProfilesState } from '@/hooks';
import { t } from '@/i18n';
import { ROW_HEIGHT, useTheme } from '@/theme';
import { Avatar, Icon, Pressable, Row, ROW_INSET, Text } from '@/ui';

interface Props {
  member: GroupMember;
  profiles: ProfilesState;
  isSelf: boolean;
  canManage: boolean;
  onSetRole: (role: 'editor' | 'member') => void;
  onRemove: () => void;
}

const ROLE_LABEL: Record<GroupMember['role'], string> = {
  owner: t('groups.roleOwner'),
  editor: t('groups.roleEditor'),
  member: t('groups.roleMember'),
};

function Body({ member, profiles, isSelf, manageable }: Props & { manageable: boolean }) {
  const theme = useTheme();
  const name = profiles.nameOf(member.userId);
  const profile = profiles.byId.get(member.userId);

  return (
    <Row
      gap="md"
      align="center"
      style={{
        minHeight: ROW_HEIGHT,
        paddingHorizontal: ROW_INSET,
        paddingVertical: theme.spacing.sm,
      }}
    >
      <Avatar
        initials={profiles.initialsOf(member.userId)}
        imageUrl={profile?.avatarUrl}
        tint={theme.ramp(profiles.colourOf(member.userId)).soft}
        textColor={theme.ramp(profiles.colourOf(member.userId)).text}
      />

      <Text variant="body" numberOfLines={1} style={{ flex: 1 }}>
        {isSelf ? t('groups.you', { name }) : name}
      </Text>

      <Text variant="body" color="secondary">
        {ROLE_LABEL[member.role]}
      </Text>

      {manageable ? (
        <Icon name="chevron.right" size={13} tint={theme.color.textTertiary} />
      ) : null}
    </Row>
  );
}

export function MemberRow(props: Props) {
  const { member, profiles, isSelf, canManage, onSetRole, onRemove } = props;
  const manageable = canManage && !isSelf && member.role !== 'owner';

  if (!manageable) return <Body {...props} manageable={false} />;

  const name = profiles.nameOf(member.userId);
  const openActions = () =>
    Alert.alert(name, undefined, [
      {
        text: member.role === 'editor' ? t('groups.demote') : t('groups.promote'),
        onPress: () => onSetRole(member.role === 'editor' ? 'member' : 'editor'),
      },
      { text: t('groups.removeMember'), style: 'destructive', onPress: onRemove },
      { text: t('common.cancel'), style: 'cancel' },
    ]);

  return (
    <Pressable onPress={openActions} haptic="selection">
      <Body {...props} manageable />
    </Pressable>
  );
}
