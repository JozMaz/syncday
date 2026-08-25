import { Fragment, type ReactNode } from 'react';
import { useTheme } from '@/theme';
import { useContentWidth } from './ContentWidth';
import { Row } from './Stack';

interface Props<T> {
  items: readonly T[];
  keyOf: (item: T) => string;
  children: (item: T, size: number) => ReactNode;
  columns?: number;
  /** Horizontal padding applied by the surrounding card. */
  inset?: number;
}

/**
 * Wrapping grid sized from the measured container. Preferred over a horizontal
 * scroller inside a form: everything stays visible and nothing can overflow the
 * card it sits in.
 */
export function TileGrid<T>({ items, keyOf, children, columns = 4, inset = 0 }: Props<T>) {
  const theme = useTheme();
  const gap = theme.spacing.sm;
  const available = useContentWidth() - inset * 2;
  const size = Math.floor((available - gap * (columns - 1)) / columns);

  return (
    <Row wrap style={{ gap, width: available }}>
      {items.map((item) => (
        <Fragment key={keyOf(item)}>{children(item, size)}</Fragment>
      ))}
    </Row>
  );
}
