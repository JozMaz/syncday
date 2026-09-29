import { formatRange, mergeSpans } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Pressable, Text } from '@/ui';
import type { OverlapBlock as Block, OverlapEntry } from './useEventOverlaps';

interface Props {
  block: Block;
  frame: { top: number; left: number; width: number; height: number };
  /** Minutes to pixels within this block, for marking where it is shared. */
  pxPerMinute: number;
  /** Set on the event itself: the stretches it shares, washed in red. */
  clashes?: readonly OverlapEntry[];
  onPress?: () => void;
}

const TIME_ROOM = 40;

/** One event drawn the way the day list draws it: soft fill, coloured edge, title. */
export function OverlapBlock({ block, frame, pxPerMinute, clashes, onPress }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(block.activity?.color ?? theme.accentKey);
  const { segment } = block;
  const self = clashes !== undefined;
  const shared = mergeSpans((clashes ?? []).map((entry) => entry.window));

  const body = (
    <View
      style={{
        flex: 1,
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: ramp.soft,
        borderWidth: self ? 1.5 : 1,
        borderColor: self ? ramp.base : ramp.border,
        borderLeftWidth: 3,
        borderLeftColor: ramp.base,
        paddingHorizontal: 6,
        paddingVertical: 3,
      }}
    >
      {shared.map((span) => (
        <View
          key={span.startMinute}
          style={{
            position: 'absolute',
            top: (span.startMinute - segment.startMinute) * pxPerMinute,
            height: (span.endMinute - span.startMinute) * pxPerMinute,
            right: 0,
            width: 4,
            backgroundColor: theme.color.danger,
          }}
        />
      ))}
      <Text variant="caption" tint={ramp.text} numberOfLines={1}>
        {block.title}
      </Text>
      {!self && frame.height >= TIME_ROOM ? (
        <Text variant="caption" color="secondary" numberOfLines={1} style={{ fontSize: 11 }}>
          {formatRange(segment.startMinute, segment.endMinute)}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={{ position: 'absolute', ...frame }}>
      {onPress ? (
        <Pressable onPress={onPress} haptic="selection" style={{ flex: 1 }}>
          {body}
        </Pressable>
      ) : (
        body
      )}
    </View>
  );
}
