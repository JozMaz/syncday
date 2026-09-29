import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';
import { RING_SIZE, TileFrame } from './TileFrame';

interface Props {
  onPress: () => void;
  locked?: boolean;
}

export function AddHabitTile({ onPress, locked }: Props) {
  const theme = useTheme();

  return (
    <TileFrame onPress={onPress} haptic="selection">
      <View
        style={{
          width: RING_SIZE,
          height: RING_SIZE,
          borderRadius: RING_SIZE / 2,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: theme.color.separator,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={locked ? 'lock.fill' : 'plus'} size={20} tint={theme.color.textTertiary} />
      </View>
      <Text variant="caption" color="secondary">
        {t('habits.add')}
      </Text>
    </TileFrame>
  );
}
