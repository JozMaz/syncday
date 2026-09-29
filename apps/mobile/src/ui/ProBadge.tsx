import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Icon } from './Icon';
import { Text } from './Text';

export function ProBadge() {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.color.accentSoft,
      }}
    >
      <Icon name="crown.fill" size={10} tint={theme.color.accentText} />
      <Text variant="caption" tint={theme.color.accentText} style={{ fontWeight: '700' }}>
        PRO
      </Text>
    </View>
  );
}
