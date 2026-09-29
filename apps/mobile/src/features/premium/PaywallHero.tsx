import type { AccountType } from '@scheduler/core';
import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Appear, Column, Icon, Text } from '@/ui';

const TITLES = {
  personal: 'premium.title',
  family: 'premium.titleFamily',
  business: 'premium.titleBusiness',
  group: 'premium.titleGroup',
} as const;

export function PaywallHero({ accountType }: { accountType: AccountType | null }) {
  const theme = useTheme();

  return (
    <Appear>
      <Column gap="sm" align="center">
        <View
          style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            backgroundColor: theme.color.accent,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: theme.color.accent,
            shadowOpacity: 0.45,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 8 },
          }}
        >
          <Icon name="crown.fill" size={38} tint={theme.color.onAccent} effect="bounce" />
        </View>
        <Text variant="display" align="center">
          {t(TITLES[accountType ?? 'personal'])}
        </Text>
        <Text variant="body" color="secondary" align="center">
          {t('premium.subtitle')}
        </Text>
      </Column>
    </Appear>
  );
}
