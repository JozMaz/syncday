import { COLOR_KEYS, type ColorKey } from '@scheduler/core';
import { View } from 'react-native';
import { rampFor, useTheme, type Scheme } from '@/theme';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { Row } from './Stack';

interface Props {
  value: ColorKey;
  onChange: (color: ColorKey) => void;
  scheme?: Scheme;
  /** Defaults to the full activity palette; settings pass the shorter accent set. */
  options?: readonly ColorKey[];
  /** Drawn with a lock; a tap reports them to `onLocked` instead of choosing. */
  isLocked?: (color: ColorKey) => boolean;
  onLocked?: (color: ColorKey) => void;
}

export function ColorSwatches({
  value,
  onChange,
  scheme,
  options = COLOR_KEYS,
  isLocked,
  onLocked,
}: Props) {
  const theme = useTheme();

  return (
    <Row gap="sm" wrap>
      {options.map((key) => {
        const ramp = rampFor(key, scheme ?? theme.scheme);
        const locked = isLocked?.(key) ?? false;
        const selected = key === value && !locked;

        return (
          <Pressable
            key={key}
            haptic="selection"
            onPress={() => (locked ? onLocked?.(key) : onChange(key))}
          >
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: ramp.base,
                borderWidth: selected ? 3 : 0,
                borderColor: theme.color.text,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: locked ? 0.55 : 1,
              }}
            >
              {locked ? <Icon name="lock.fill" size={12} tint={ramp.onBase} /> : null}
            </View>
          </Pressable>
        );
      })}
    </Row>
  );
}
