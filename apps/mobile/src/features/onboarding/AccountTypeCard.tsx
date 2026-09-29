import { ACCOUNT_PROFILES, type AccountType } from '@scheduler/core';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, FeatureLine, Icon, LAYOUT, Pressable, Row, Text } from '@/ui';
import { TYPE_COPY } from './accountTypeCopy';

interface Props {
  type: AccountType;
  selected: boolean;
  onSelect: () => void;
}

/** Collapsed to a line when not chosen; the chosen one opens up to show what it brings. */
export function AccountTypeCard({ type, selected, onSelect }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(ACCOUNT_PROFILES[type].color);
  const copy = TYPE_COPY[type];

  return (
    <Animated.View layout={LAYOUT}>
      <Pressable
        onPress={onSelect}
        haptic="selection"
        scaleOnPress
        dimOnPress={false}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        style={{
          borderRadius: theme.radius.xl,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? ramp.base : theme.color.separator,
          backgroundColor: selected ? ramp.soft : theme.color.surface,
          padding: theme.spacing.lg,
          shadowColor: ramp.base,
          shadowOpacity: selected ? 0.3 : 0,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        <Column gap="md">
          <Row gap="md" align="center">
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: selected ? ramp.base : ramp.soft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon
                name={ACCOUNT_PROFILES[type].symbol}
                size={20}
                tint={selected ? ramp.onBase : ramp.text}
                effect="bounce"
                trigger={selected}
              />
            </View>
            <Column gap="xs" style={{ flex: 1 }}>
              <Text variant="headline">{t(copy.title)}</Text>
              <Text variant="caption" color="secondary">
                {t(copy.tagline)}
              </Text>
            </Column>
            {selected ? (
              <Icon name="checkmark.circle.fill" size={22} tint={ramp.base} effect="pop" />
            ) : null}
          </Row>

          {selected ? (
            <Animated.View entering={FadeIn.duration(220).delay(80)} style={{ gap: theme.spacing.sm }}>
              {copy.features.map((feature) => (
                <FeatureLine
                  key={feature.text}
                  symbol={feature.symbol}
                  text={t(feature.text)}
                  tint={ramp.text}
                  pro={feature.pro}
                />
              ))}
            </Animated.View>
          ) : null}
        </Column>
      </Pressable>
    </Animated.View>
  );
}
