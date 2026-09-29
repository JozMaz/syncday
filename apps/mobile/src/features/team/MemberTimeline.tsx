import { groupColour } from '@scheduler/core';
import { View } from 'react-native';
import { useProfiles } from '@/hooks';
import { useTheme } from '@/theme';
import { Avatar, Icon, Row, Text } from '@/ui';
import type { MemberAvailability } from '@/sync';
import { position } from './timelineScale';

export const NAME_WIDTH = 72;

/** One person's day: group events in the group's colour, private time as plain grey. */
export function MemberTimeline({ member, groupId }: { member: MemberAvailability; groupId: string }) {
  const theme = useTheme();
  const profiles = useProfiles();
  const colour = theme.ramp(profiles.colourOf(member.userId));
  const tint = theme.ramp(groupColour({ id: groupId })).base;

  return (
    <Row gap="sm" align="center">
      <Row gap="xs" align="center" style={{ width: NAME_WIDTH - 8 }}>
        <Avatar
          initials={profiles.initialsOf(member.userId)}
          imageUrl={profiles.byId.get(member.userId)?.avatarUrl}
          size={22}
          tint={colour.soft}
          textColor={colour.text}
        />
        <Text variant="caption" numberOfLines={1} style={{ flex: 1 }}>
          {profiles.nameOf(member.userId)}
        </Text>
      </Row>
      <View
        style={{
          flex: 1,
          height: 26,
          borderRadius: 8,
          backgroundColor: theme.color.surfaceSunken,
          overflow: 'hidden',
        }}
      >
        {member.busy.map((block, index) => (
          <View
            key={index}
            style={{
              position: 'absolute',
              top: 3,
              bottom: 3,
              left: `${position(block.startMinute) * 100}%`,
              width: `${(position(block.endMinute) - position(block.startMinute)) * 100}%`,
              borderRadius: 5,
              backgroundColor: block.title === null ? theme.color.textTertiary : tint,
              opacity: block.title === null ? 0.45 : 0.9,
            }}
          />
        ))}
      </View>
      {member.shareBusy ? null : (
        <Icon name="eye.slash" size={11} tint={theme.color.textTertiary} />
      )}
    </Row>
  );
}
