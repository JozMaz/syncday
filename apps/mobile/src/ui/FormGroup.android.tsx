import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { GUTTER, useTheme } from '@/theme';
import { useBleed } from './Bleed';
import type { FormGroupProps } from './FormGroup.types';
import { keyedRows } from './keyedRows';

/** Edge-to-edge rows with dividers inset from the start only, the Android list idiom. */
export function FormGroup({ children, inset = GUTTER }: FormGroupProps) {
  const theme = useTheme();
  const bleed = useBleed();

  return (
    <View
      style={{
        marginHorizontal: -bleed,
        backgroundColor: theme.color.surface,
        borderRadius: bleed ? 0 : theme.radius.lg,
        overflow: 'hidden',
      }}
    >
      {keyedRows(children).map(({ key, child }, index) => (
        <Fragment key={key}>
          {index > 0 ? (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                marginLeft: inset,
                backgroundColor: theme.color.separator,
              }}
            />
          ) : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}
