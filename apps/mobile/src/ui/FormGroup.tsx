import { Children, Fragment, type ReactNode } from 'react';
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
        <Fragment key={index}>
          {index > 0 ? <Separator inset={inset ?? theme.spacing.lg} /> : null}
          {child}
        </Fragment>
      ))}
    </Surface>
  );
}
