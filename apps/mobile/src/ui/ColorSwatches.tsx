import { COLOR_KEYS, type ColorKey } from '@scheduler/core';
import { View } from 'react-native';
import { rampFor, useTheme, type Scheme } from '@/theme';
import { Pressable } from './Pressable';
import { Row } from './Stack';

interface Props {
  value: ColorKey;
  onChange: (color: ColorKey) => void;
  scheme?: Scheme;
  /** Defaults to the full activity palette; settings pass the shorter accent set. */
  options?: readonly ColorKey[];
}

export function ColorSwatches({ value, onChange, scheme, options = COLOR_KEYS }: Props) {
  const theme = useTheme();

  return (
    <Row gap="sm" wrap>
      {options.map((key) => {
        const ramp = rampFor(key, scheme ?? theme.scheme);
        const selected = key === value;

        return (
          <Pressable key={key} haptic="selection" onPress={() => onChange(key)}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: ramp.base,
                borderWidth: selected ? 3 : 0,
                borderColor: theme.color.text,
              }}
            />
          </Pressable>
        );
      })}
    </Row>
  );
}
