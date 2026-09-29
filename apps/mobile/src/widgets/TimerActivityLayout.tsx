import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  font,
  foregroundStyle,
  frame,
  lineLimit,
  monospacedDigit,
  padding,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import type { LiveActivityEnvironment, LiveActivityLayout } from 'expo-widgets';
import type { TimerActivityProps } from './timerActivityTypes';

/**
 * One layout for a focus session and for the event happening now. The clock
 * and bar are driven by the system from `startsAt`/`endsAt`, so they keep
 * moving with the app suspended. Runs inside the widget extension, so every
 * helper lives in the body.
 */
export function TimerActivity(
  props: TimerActivityProps,
  environment: LiveActivityEnvironment,
): LiveActivityLayout {
  'widget';

  const color = environment.colorScheme === 'dark' ? props.tone.dark : props.tone.light;
  const range = { lower: new Date(props.startsAt), upper: new Date(props.endsAt) };
  const caption = [font({ size: 11, weight: 'semibold' }), foregroundStyle('secondary')];

  const clock = (size: number) =>
    props.pausedLabel ? (
      <Text modifiers={[font({ size, weight: 'semibold' }), monospacedDigit(), foregroundStyle('secondary')]}>
        {props.pausedLabel}
      </Text>
    ) : (
      <Text
        timerInterval={range}
        countsDown
        modifiers={[font({ size, weight: 'semibold' }), monospacedDigit(), foregroundStyle(color)]}
      />
    );

  const bar = props.pausedLabel ? null : (
    <ProgressView timerInterval={range} countsDown={false} modifiers={[tint(color)]} />
  );

  return {
    banner: (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 16 })]}>
        <HStack spacing={10}>
          <Image systemName={props.symbol} size={22} color={color} />
          <VStack alignment="leading" spacing={2}>
            <Text modifiers={caption}>{props.label}</Text>
            <Text modifiers={[font({ size: 17, weight: 'bold' }), lineLimit(1)]}>{props.title}</Text>
          </VStack>
          <Spacer />
          {clock(28)}
        </HStack>
        {bar}
      </VStack>
    ),
    compactLeading: <Image systemName={props.symbol} size={14} color={color} />,
    compactTrailing: (
      <VStack modifiers={[frame({ maxWidth: 52 })]}>{clock(14)}</VStack>
    ),
    minimal: <Image systemName={props.symbol} size={13} color={color} />,
    expandedLeading: (
      <HStack spacing={6} modifiers={[padding({ leading: 6 })]}>
        <Image systemName={props.symbol} size={18} color={color} />
        <Text modifiers={caption}>{props.label}</Text>
      </HStack>
    ),
    expandedTrailing: <VStack modifiers={[padding({ trailing: 6 })]}>{clock(22)}</VStack>,
    expandedCenter: (
      <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1)]}>{props.title}</Text>
    ),
    expandedBottom: (
      <VStack modifiers={[padding({ horizontal: 8, bottom: 6 })]}>{bar}</VStack>
    ),
  };
}
