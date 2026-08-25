import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, Text } from 'react-native';
import { useTheme } from '@/theme';

export interface IconProps {
  name: string;
  size?: number;
  tint?: string;
  weight?: SymbolViewProps['weight'];
}

export function Icon({ name, size = 20, tint, weight = 'semibold' }: IconProps) {
  const theme = useTheme();
  const color = tint ?? theme.color.text;

  if (Platform.OS !== 'ios') {
    return <Text style={{ fontSize: size, color }}>◆</Text>;
  }

  return (
    <SymbolView
      name={name as SymbolViewProps['name']}
      size={size}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
    />
  );
}
