import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, lineLimit, padding } from '@expo/ui/swift-ui/modifiers';
import type { WidgetEnvironment } from 'expo-widgets';
import type { CurrentActivityProps, WidgetEntryItem, WidgetTone } from './types';

/**
 * The `'widget'` directive makes Babel stringify this function so it can run
 * inside the WidgetKit extension. Nothing outside the body is in scope there,
 * so every helper has to be declared locally.
 */
export function CurrentActivity(props: CurrentActivityProps, context: WidgetEnvironment) {
  'widget';

  const { current, next, rest, emptyLabel } = props;
  const { widgetFamily, colorScheme } = context;
  const compact = widgetFamily === 'systemSmall' || widgetFamily === 'accessoryCircular';

  const caption = [font({ size: 11, weight: 'semibold' }), foregroundStyle('secondary')];
  const tint = (tone: WidgetTone) => (colorScheme === 'dark' ? tone.dark : tone.light);

  const row = (item: WidgetEntryItem, key: string) => (
    <HStack key={key} spacing={6}>
      <Image systemName={item.symbol} size={11} color={tint(item.tone)} />
      <Text modifiers={[font({ size: 12, weight: 'medium' }), lineLimit(1)]}>{item.title}</Text>
      <Spacer />
      <Text modifiers={[font({ size: 11 }), foregroundStyle('secondary')]}>{item.range}</Text>
    </HStack>
  );

  if (!current && !next) {
    return (
      <VStack modifiers={[padding({ all: 12 })]}>
        <Text modifiers={caption}>{emptyLabel}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={compact ? 4 : 8} modifiers={[padding({ all: 12 })]}>
      {current ? (
        <VStack alignment="leading" spacing={2}>
          <HStack spacing={5}>
            <Image systemName={current.symbol} size={13} color={tint(current.tone)} />
            <Text modifiers={caption}>NOW</Text>
          </HStack>
          <Text modifiers={[font({ size: compact ? 17 : 20, weight: 'bold' }), lineLimit(1)]}>
            {current.title}
          </Text>
          <Text modifiers={[font({ size: 12 }), foregroundStyle('secondary')]}>
            {current.remaining + ' left'}
          </Text>
        </VStack>
      ) : null}

      {next && !compact ? (
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={caption}>NEXT</Text>
          {row(next, 'next')}
        </VStack>
      ) : null}

      {widgetFamily === 'systemLarge' && rest.length > 0
        ? rest.map((item, index) => row(item, 'rest-' + index))
        : null}
    </VStack>
  );
}
