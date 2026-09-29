import { useState } from 'react';
import { useGroupNotes, useGroups, useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useViewerId } from '@/sync';
import { useTheme } from '@/theme';
import { Appear, Column, GlassSurface, Icon, Pressable, Row, Text } from '@/ui';
import { markSeen, seenUntil } from './seenNotes';

/** The newest announcement from someone else, until it has been read. */
export function AnnouncementBanner() {
  const theme = useTheme();
  const viewerId = useViewerId();
  const profiles = useProfiles();
  const { byId } = useGroups();
  const [seen, setSeen] = useState(seenUntil);
  const latest = useGroupNotes().find((note) => note.authorId !== viewerId);

  if (!latest || latest.createdAt <= seen) return null;
  const group = latest.groupId ? byId.get(latest.groupId)?.group.name : null;

  const dismiss = () => {
    markSeen(latest.createdAt);
    setSeen(latest.createdAt);
  };

  return (
    <Appear>
      <GlassSurface padded radius="xl">
        <Row gap="md" align="flex-start">
          <Icon name="megaphone.fill" size={20} tint={theme.color.accent} effect="bounce" />
          <Column gap="xs" style={{ flex: 1 }}>
            <Text variant="body">{latest.text}</Text>
            <Text variant="caption" color="tertiary">
              {t('notes.from', { name: profiles.nameOf(latest.authorId), group: group ?? '' })}
            </Text>
          </Column>
          <Pressable haptic="selection" hitSlop={10} onPress={dismiss}>
            <Icon name="xmark" size={13} tint={theme.color.textTertiary} />
          </Pressable>
        </Row>
      </GlassSurface>
    </Appear>
  );
}
