import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, lineLimit, padding, tint } from '@expo/ui/swift-ui/modifiers';
import type { WidgetEnvironment } from 'expo-widgets';
import type { HabitsWidgetProps } from './habitsTypes';

/** Runs inside the widget extension; every helper stays in the body. */
export function HabitsWidget(props: HabitsWidgetProps, context: WidgetEnvironment) {
  'widget';

  const { widgetFamily, colorScheme } = context;
  const small = widgetFamily === 'systemSmall';
  const shown = props.habits.slice(0, small ? 2 : 4);

  if (props.locked || shown.length === 0) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
        <Image systemName="drop.fill" size={20} color="#3AA0FF" />
        <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>{props.message}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={small ? 8 : 10} modifiers={[padding({ all: 12 })]}>
      {shown.map((habit, index) => {
        const color = colorScheme === 'dark' ? habit.tone.dark : habit.tone.light;
        return (
          <VStack key={'habit-' + index} alignment="leading" spacing={3}>
            <HStack spacing={5}>
              <Image systemName={habit.symbol} size={12} color={color} />
              <Text modifiers={[font({ size: 12, weight: 'semibold' }), lineLimit(1)]}>{habit.name}</Text>
              <Spacer />
              {habit.streak >= 2 ? (
                <HStack spacing={2}>
                  <Image systemName="flame.fill" size={10} color="#FF8A3D" />
                  <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle('#FF8A3D')]}>
                    {String(habit.streak)}
                  </Text>
                </HStack>
              ) : null}
            </HStack>
            <ProgressView value={habit.progress} modifiers={[tint(color)]} />
            {small ? null : (
              <Text modifiers={[font({ size: 11 }), foregroundStyle('secondary')]}>{habit.amount}</Text>
            )}
          </VStack>
        );
      })}
    </VStack>
  );
}
