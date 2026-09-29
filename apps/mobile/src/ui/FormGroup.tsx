import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { useTheme } from '@/theme';
import { Separator } from './Separator';
import { Surface } from './Surface';

interface Props {
  children: ReactNode;
  inset?: number;
}

/** Grouped card with hairlines between rows, the way iOS settings lists read. */
export function FormGroup({ children, inset }: Props) {
  const theme = useTheme();
  const items = Children.toArray(children).filter(Boolean);

  return (
    <Surface radius="lg">
      {items.map((child, index) => (
        // The child's own key, so a row keeps its identity when one above it goes.
        <Fragment key={isValidElement(child) && child.key !== null ? child.key : index}>
          {index > 0 ? <Separator inset={inset ?? theme.spacing.lg} /> : null}
          {child}
        </Fragment>
      ))}
    </Surface>
  );
}
