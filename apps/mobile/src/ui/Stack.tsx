import { View, type ViewProps } from 'react-native';
import { SPACING } from '@/theme';

type Gap = keyof typeof SPACING | number;

export interface StackProps extends ViewProps {
  gap?: Gap;
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  flex?: number;
  wrap?: boolean;
}

const resolve = (gap: Gap | undefined) =>
  gap === undefined ? undefined : typeof gap === 'number' ? gap : SPACING[gap];

function make(direction: 'row' | 'column') {
  return function StackComponent({
    gap,
    align,
    justify,
    flex,
    wrap,
    style,
    ...rest
  }: StackProps) {
    return (
      <View
        style={[
          {
            flexDirection: direction,
            gap: resolve(gap),
            alignItems: align,
            justifyContent: justify,
            flex,
            flexWrap: wrap ? 'wrap' : undefined,
          },
          style,
        ]}
        {...rest}
      />
    );
  };
}

export const Row = make('row');
export const Column = make('column');
