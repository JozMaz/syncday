import { useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useViewerId } from '@/sync';
import { useTheme } from '@/theme';
import { Avatar, Row, Text } from '@/ui';

/** "For Anna" on a group event meant for one person; "For you" when that is the viewer. */
export function AssigneeTag({ assigneeId }: { assigneeId: string | null }) {
  const theme = useTheme();
  const viewerId = useViewerId();
  const profiles = useProfiles();
  if (!assigneeId) return null;

  const colour = theme.ramp(profiles.colourOf(assigneeId));
  const name = assigneeId === viewerId ? t('today.you') : profiles.nameOf(assigneeId);

  return (
    <Row gap="xs" align="center">
      <Avatar
        initials={profiles.initialsOf(assigneeId)}
        imageUrl={profiles.byId.get(assigneeId)?.avatarUrl}
        size={14}
        tint={colour.soft}
        textColor={colour.text}
      />
      <Text variant="caption" tint={colour.text} numberOfLines={1} style={{ fontSize: 11 }}>
        {t('event.forPerson', { name })}
      </Text>
    </Row>
  );
}
