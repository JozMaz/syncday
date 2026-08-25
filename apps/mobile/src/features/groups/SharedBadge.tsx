import { useGroups, useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useViewerId } from '@/sync';
import { useTheme } from '@/theme';
import { Avatar, Icon, Row, Text } from '@/ui';

interface Props {
  groupId: string | null;
  authorId: string | null;
  size?: 'compact' | 'full';
}

/**
 * Says whose event this is. Shown only for a group event somebody else added —
 * on your own, the name would be noise.
 */
export function SharedBadge({ groupId, authorId, size = 'compact' }: Props) {
  const theme = useTheme();
  const viewerId = useViewerId();
  const { byId } = useGroups();
  const profiles = useProfiles();

  if (!groupId) return null;

  const group = byId.get(groupId);
  const mine = !authorId || authorId === viewerId;
  const compact = size === 'compact';

  const label = mine
    ? (group?.group.name ?? t('groups.title'))
    : `${profiles.nameOf(authorId)} · ${group?.group.name ?? t('groups.title')}`;

  return (
    <Row gap="xs" align="center">
      {mine ? (
        <Icon name="person.2.fill" size={compact ? 10 : 13} tint={theme.color.textTertiary} />
      ) : (
        <Avatar
          initials={profiles.initialsOf(authorId)}
          imageUrl={profiles.byId.get(authorId ?? '')?.avatarUrl}
          size={compact ? 16 : 22}
          tint={theme.ramp(profiles.colourOf(authorId)).soft}
          textColor={theme.ramp(profiles.colourOf(authorId)).text}
        />
      )}

      <Text
        variant="caption"
        color="tertiary"
        numberOfLines={1}
        style={compact ? { fontSize: 11 } : undefined}
      >
        {label}
      </Text>
    </Row>
  );
}
