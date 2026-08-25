import type { NativeStackHeaderItem, NativeStackHeaderItemButton } from 'expo-router';

type IconSpec = NativeStackHeaderItemButton['icon'];

interface ButtonOptions {
  label: string;
  sf: string;
  onPress: () => void;
  variant?: NativeStackHeaderItemButton['variant'];
  tintColor?: string;
  disabled?: boolean;
  /** `false` groups neighbouring buttons into one shared glass pill. */
  standalone?: boolean;
}

export function headerButton({
  label,
  sf,
  onPress,
  variant = 'plain',
  tintColor,
  disabled,
  standalone = true,
}: ButtonOptions): NativeStackHeaderItem {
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
