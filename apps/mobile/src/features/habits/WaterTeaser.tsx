import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, ProBadge, Ring, Text } from '@/ui';
import { RING_SIZE, TileFrame } from './TileFrame';

/** What a free account sees: the water goal, shown but locked. */
export function WaterTeaser({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  const ramp = theme.ramp('sky');

  return (
    <TileFrame onPress={onPress} haptic="selection">
      <Ring progress={0.35} size={RING_SIZE} tint={ramp.base} track={ramp.soft}>
        <Icon name="drop.fill" size={22} tint={ramp.text} effect="wave" />
      </Ring>
      <Text variant="caption" numberOfLines={1}>
        {t('habits.water')}
      </Text>
      <View style={{ alignItems: 'center' }}>
        <ProBadge />
      </View>
    </TileFrame>
  );
}
