import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Column, Icon, Pressable, Text, TileGrid } from '@/ui';
import type { SFSymbol } from 'sf-symbols-typescript';
import { SYMBOL_GROUPS, type SymbolGroup } from './symbols';

const RING_GAP = 3;
const RING_WIDTH = 2;

interface Props {
  /** A stored symbol is arbitrary user data, so this is a plain string. */
  value: string;
  tint: string;
  onChange: (symbol: SFSymbol) => void;
  inset?: number;
  groups?: readonly SymbolGroup[];
}

export function SymbolPicker({ value, tint, onChange, inset = 0, groups = SYMBOL_GROUPS }: Props) {
  const theme = useTheme();

  return (
    <Column gap="lg">
      {groups.map((group) => (
        <Column key={group.title} gap="sm">
          <Text variant="caption" color="tertiary">
            {group.title.toUpperCase()}
          </Text>

          <TileGrid items={group.symbols} keyOf={(symbol) => symbol} columns={7} inset={inset}>
            {(symbol, size) => {
              const selected = symbol === value;
              const inner = size - (RING_GAP + RING_WIDTH) * 2;

              // Same rule as the activity grid: the ring marks the choice, the
              // fill stays put.
              return (
                <Pressable haptic="selection" onPress={() => onChange(symbol)} dimOnPress={false}>
                  <View
                    style={{
                      width: size,
                      height: size,
                      borderRadius: Math.round(size * 0.29),
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: RING_WIDTH,
                      borderColor: selected ? tint : 'transparent',
                    }}
                  >
                    <View
                      style={{
                        width: inner,
                        height: inner,
                        borderRadius: Math.round(inner * 0.29),
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: theme.color.surfaceSunken,
                      }}
                    >
                      <Icon
                        name={symbol}
                        size={Math.round(inner * 0.52)}
                        tint={selected ? tint : theme.color.textSecondary}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            }}
          </TileGrid>
        </Column>
      ))}
    </Column>
  );
}
