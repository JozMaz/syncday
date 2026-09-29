import { Fragment } from 'react';
import { useTheme } from '@/theme';
import type { FormGroupProps } from './FormGroup.types';
import { keyedRows } from './keyedRows';
import { Separator } from './Separator';
import { Surface } from './Surface';

/** Grouped card with hairlines between rows, the way iOS settings lists read. */
export function FormGroup({ children, inset }: FormGroupProps) {
  const theme = useTheme();

  return (
    <Surface radius="lg">
      {keyedRows(children).map(({ key, child }, index) => (
        <Fragment key={key}>
          {index > 0 ? <Separator inset={inset ?? theme.spacing.lg} /> : null}
          {child}
        </Fragment>
      ))}
    </Surface>
  );
}
