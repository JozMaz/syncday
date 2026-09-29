import type { PurchasesPackage } from 'react-native-purchases';
import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { AnimatedCheck, Column, Pressable, Row, Text } from '@/ui';
import { planDetail, planTitle } from './planCopy';

interface Props {
  pkg: PurchasesPackage;
  selected: boolean;
  saving: number | null;
  onSelect: () => void;
}

export function PlanOption({ pkg, selected, saving, onSelect }: Props) {
  const theme = useTheme();
  const detail = planDetail(pkg);

  return (
    <Pressable
      haptic="selection"
      scaleOnPress
      dimOnPress={false}
      onPress={onSelect}
      style={{
        borderRadius: theme.radius.lg,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme.color.accent : theme.color.separator,
        backgroundColor: selected ? theme.color.accentSoft : theme.color.surface,
        padding: theme.spacing.lg,
      }}
    >
      <Row gap="md" align="center">
        <AnimatedCheck done={selected} size={22} />
        <Column gap="xs" style={{ flex: 1 }}>
          <Row gap="sm" align="center">
            <Text variant="headline">{planTitle(pkg)}</Text>
            {saving ? (
              <View
                style={{
                  borderRadius: theme.radius.pill,
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  backgroundColor: theme.color.accent,
                }}
              >
                <Text variant="caption" tint={theme.color.onAccent} style={{ fontWeight: '700' }}>
                  {t('premium.save', { percent: saving })}
                </Text>
              </View>
            ) : null}
          </Row>
          {detail ? (
            <Text variant="caption" color="secondary">
              {detail}
            </Text>
          ) : null}
        </Column>
        <Text variant="headline">{pkg.product.priceString}</Text>
      </Row>
    </Pressable>
  );
}
