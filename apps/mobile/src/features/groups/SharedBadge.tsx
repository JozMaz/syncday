import { useGroups, useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useViewerId } from '@/sync';
import { useTheme } from '@/theme';
import { Avatar, Row, Text } from '@/ui';
import { GroupDot } from './GroupDot';

interface Props {
  groupId: string | null;
  authorId: string | null;
  size?: 'compact' | 'full';
  /** Leaves out the group name, e.g. in a view showing only that group. */
  hideGroup?: boolean;
}

/**
 * Says which group an event belongs to, in the group's colour, and who added
 * it when that was somebody else. Personal events carry no badge.
 */
export function SharedBadge({ groupId, authorId, size = 'compact', hideGroup }: Props) {
  const theme = useTheme();
  const viewerId = useViewerId();
  const { byId } = useGroups();
  const profiles = useProfiles();

  if (!groupId) return null;

  const group = byId.get(groupId);
  const mine = !authorId || authorId === viewerId;
  const compact = size === 'compact';

  const groupName = group?.group.name ?? t('groups.title');
  if (mine && hideGroup) return null;
  const label = mine
    ? groupName
    : hideGroup
      ? profiles.nameOf(authorId)
      : `${profiles.nameOf(authorId)} · ${groupName}`;

  return (
    <Row gap="xs" align="center">
      {mine ? (
        <GroupDot groupId={groupId} size={compact ? 7 : 10} />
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
