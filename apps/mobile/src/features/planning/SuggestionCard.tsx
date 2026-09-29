import { formatRange, type Activity, type GapSuggestion } from '@scheduler/core';
import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Appear, Column, Icon, Pressable, Row, Text } from '@/ui';

interface Props {
  suggestion: GapSuggestion;
  activity: Activity;
  index: number;
  onPick: () => void;
}

export function SuggestionCard({ suggestion, activity, index, onPick }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(activity.color);
  const end = suggestion.startMinute + suggestion.durationMin;

  return (
    <Appear index={index} staggerMs={50}>
      <Pressable
        onPress={onPick}
        haptic="medium"
        scaleOnPress
        dimOnPress={false}
        style={{
          borderRadius: theme.radius.lg,
          backgroundColor: ramp.soft,
          borderWidth: 1,
          borderColor: ramp.border,
          padding: theme.spacing.lg,
        }}
      >
        <Row gap="md" align="center">
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: ramp.base,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={activity.symbol} size={18} tint={ramp.onBase} effect="bounce" />
          </View>
          <Column gap="xs" style={{ flex: 1 }}>
            <Text variant="headline">{activity.name}</Text>
            <Text variant="caption" color="secondary">
              {formatRange(suggestion.startMinute, end)}
              {suggestion.timesAround > 0 ? ` · ${t('planning.usually')}` : ''}
            </Text>
          </Column>
          <Icon name="plus.circle.fill" size={22} tint={ramp.base} />
        </Row>
      </Pressable>
    </Appear>
  );
}
