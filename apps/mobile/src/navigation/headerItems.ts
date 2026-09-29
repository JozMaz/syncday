import type { NativeStackHeaderItem, NativeStackHeaderItemButton } from 'expo-router';
import type { HeaderAction } from './headerActions.types';

type IconSpec = NativeStackHeaderItemButton['icon'];

export function headerButton({
  label,
  sf,
  onPress,
  variant = 'plain',
  tintColor,
  disabled,
  standalone = true,
}: HeaderAction): NativeStackHeaderItem {
  return {
    type: 'button',
    label,
    icon: { type: 'sfSymbol', name: sf } as IconSpec,
    variant,
    tintColor,
    disabled,
    hidesSharedBackground: standalone,
    onPress,
  };
}
