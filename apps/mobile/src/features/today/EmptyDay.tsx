import { useTheme } from '@/theme';
import { t } from '@/i18n';
import { Column, Icon, Text } from '@/ui';

export function EmptyDay() {
  const theme = useTheme();

  return (
    <Column gap="md" align="center" style={{ paddingVertical: theme.spacing.xxl * 2 }}>
      <Icon name="calendar.badge.plus" size={38} tint={theme.color.textTertiary} effect="bounce" />
      <Column gap="xs" align="center">
        <Text variant="headline" color="secondary">
          {t('today.emptyTitle')}
        </Text>
        <Text variant="caption" color="tertiary" align="center">
          {t('today.emptyBody')}
        </Text>
      </Column>
    </Column>
  );
}
