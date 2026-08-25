import type { Activity } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useActivityChoices } from '@/hooks';
import { useTheme } from '@/theme';
import { Column, Icon, Pressable, Text, TileGrid } from '@/ui';

type Entry = { kind: 'activity'; activity: Activity } | { kind: 'create' };

const COLUMNS = 5;
const ICON_RATIO = 0.62;
const RADIUS_RATIO = 0.29;
/** Gap between the tile and its selection ring. */
const RING_GAP = 4;
const RING_WIDTH = 2.5;

interface Props {
  value: string;
  groupId: string | null;
  onChange: (activityId: string) => void;
  inset?: number;
}

function Tile({
  activity,
  selected,
  size,
  onPress,
}: {
  activity: Activity;
  selected: boolean;
  size: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const ramp = theme.ramp(activity.color);

  const inner = size - (RING_GAP + RING_WIDTH) * 2;

  // Every tile keeps the same fill; selection is a ring around it. Swapping the
  // fill instead only shifts saturation, which is unreadable on pale colours.
  return (
    <Pressable haptic="selection" onPress={onPress} dimOnPress={false}>
      <Column gap="xs" align="center" style={{ width: size }}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: Math.round(size * RADIUS_RATIO),
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: RING_WIDTH,
            borderColor: selected ? ramp.base : 'transparent',
          }}
        >
          <View
            style={{
              width: inner,
              height: inner,
              borderRadius: Math.round(inner * RADIUS_RATIO),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: ramp.soft,
            }}
          >
            <Icon
              name={activity.symbol}
              size={Math.round(inner * ICON_RATIO)}
              tint={ramp.text}
            />
          </View>
        </View>

        <Text
          variant="caption"
          color={selected ? 'primary' : 'secondary'}
          numberOfLines={1}
          align="center"
          style={{ fontSize: 11, lineHeight: 14, fontWeight: selected ? '600' : '500' }}
        >
          {activity.name}
        </Text>
      </Column>
    </Pressable>
  );
}

function CreateTile({ size, onPress }: { size: number; onPress: () => void }) {
  const theme = useTheme();

  return (
    <Pressable haptic="selection" onPress={onPress} dimOnPress={false}>
      <Column gap="xs" align="center" style={{ width: size }}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: Math.round(size * RADIUS_RATIO),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.color.surfaceSunken,
            borderWidth: 1,
            borderColor: theme.color.separator,
            borderStyle: 'dashed',
          }}
        >
          <Icon
            name="plus"
            size={Math.round(size * ICON_RATIO * 0.8)}
            tint={theme.color.textSecondary}
          />
        </View>

        <Text variant="caption" color="secondary" numberOfLines={1} align="center">
          New
        </Text>
      </Column>
    </Pressable>
  );
}

export function ActivityGrid({ value, groupId, onChange, inset = 0 }: Props) {
  const router = useRouter();
  const choices = useActivityChoices(groupId);
  const entries: Entry[] = [
    { kind: 'create' as const },
    ...choices.map((activity) => ({ kind: 'activity' as const, activity })),
  ];

  return (
    <TileGrid
      items={entries}
      keyOf={(entry) => (entry.kind === 'create' ? 'create' : entry.activity.id)}
      columns={COLUMNS}
      inset={inset}
    >
      {(entry, size) =>
        entry.kind === 'create' ? (
          <CreateTile size={size} onPress={() => router.push('/activity/new')} />
        ) : (
          <Tile
            activity={entry.activity}
            selected={entry.activity.id === value}
            size={size}
            onPress={() => onChange(entry.activity.id)}
          />
        )
      }
    </TileGrid>
  );
}
