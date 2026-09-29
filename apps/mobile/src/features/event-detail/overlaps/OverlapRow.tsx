import { formatRange } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useGroups } from '@/hooks';
import { useTheme } from '@/theme';
import { Chevron, Column, Icon, Pressable, ROW_INSET, Row, Text } from '@/ui';
import { OverlapPill } from './OverlapPill';
import type { OverlapEntry } from './useEventOverlaps';

const TILE = 38;

/** One clashing event: what it is, when it runs, and the part it shares; opens it on tap. */
export function OverlapRow({ entry }: { entry: OverlapEntry }) {
  const theme = useTheme();
  const router = useRouter();
  const { byId } = useGroups();
  const { segment, activity, title, window } = entry;
  const ramp = theme.ramp(activity?.color ?? theme.accentKey);
  const group = segment.groupId ? byId.get(segment.groupId)?.group.name : undefined;
  const when = formatRange(segment.startMinute, segment.endMinute);

  return (
    <Pressable
      haptic="selection"
      onPress={() =>
        router.push({
          pathname: '/event/[id]',
          params: { id: segment.ruleId, date: segment.occurrenceDate },
        })
      }
    >
      <Row gap="md" align="center" style={{ paddingHorizontal: ROW_INSET, paddingVertical: theme.spacing.md }}>
        <View
          style={{
            width: TILE,
            height: TILE,
            borderRadius: TILE / 2,
            backgroundColor: ramp.soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={activity?.symbol ?? 'calendar'} size={17} tint={ramp.text} />
        </View>

        <Column gap="xs" style={{ flex: 1 }}>
          <Text variant="headline" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="caption" color="secondary" numberOfLines={1}>
            {group ? `${when} · ${group}` : when}
          </Text>
          <OverlapPill window={window} event={segment} />
        </Column>

        <Chevron />
      </Row>
    </Pressable>
  );
}
