import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Row, Text } from '@/ui';

export function AuthDivider() {
  const theme = useTheme();
  const line = { flex: 1, height: 1, backgroundColor: theme.color.separator };

  return (
    <Row gap="md" align="center">
      <View style={line} />
      <Text variant="caption" color="tertiary">
        {t('auth.or')}
      </Text>
      <View style={line} />
    </Row>
  );
}
