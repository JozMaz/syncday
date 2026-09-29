import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Appear, Column, Icon, Row, Text } from '@/ui';
import type { Benefit } from './benefits';

export function BenefitRow({ benefit, index }: { benefit: Benefit; index: number }) {
  const theme = useTheme();
  const ramp = theme.ramp(benefit.color);

  return (
    <Appear index={index + 2} staggerMs={60}>
      <Row gap="md" align="center">
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: theme.radius.md,
            backgroundColor: ramp.soft,
            borderWidth: 1,
            borderColor: ramp.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={benefit.symbol} size={20} tint={ramp.text} effect="bounce" />
        </View>
        <Column gap="xs" style={{ flex: 1 }}>
          <Text variant="headline">{t(benefit.title)}</Text>
          <Text variant="callout" color="secondary">
            {t(benefit.body)}
          </Text>
        </Column>
      </Row>
    </Appear>
  );
}
