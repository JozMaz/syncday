import { View } from 'react-native';
import { useProfiles } from '@/hooks';
import { useTheme } from '@/theme';
import { Avatar, Row, Text } from '@/ui';

const SIZE = 26;
const OVERLAP = 8;
const SHOWN = 4;

/** The first few faces in a group, overlapping, with a count for the rest. */
export function AvatarStack({ userIds }: { userIds: string[] }) {
  const theme = useTheme();
  const profiles = useProfiles();
  const shown = userIds.slice(0, SHOWN);
  const rest = userIds.length - shown.length;

  return (
    <Row align="center">
      {shown.map((userId, index) => {
        const ramp = theme.ramp(profiles.colourOf(userId));
        return (
          <View
            key={userId}
            style={{
              marginLeft: index === 0 ? 0 : -OVERLAP,
              borderRadius: SIZE,
              borderWidth: 2,
              borderColor: theme.color.surface,
            }}
          >
            <Avatar
              initials={profiles.initialsOf(userId)}
              imageUrl={profiles.byId.get(userId)?.avatarUrl}
              size={SIZE}
              tint={ramp.soft}
              textColor={ramp.text}
            />
          </View>
        );
      })}
      {rest > 0 ? (
        <Text variant="caption" color="secondary" style={{ marginLeft: 6 }}>
          +{rest}
        </Text>
      ) : null}
    </Row>
  );
}
