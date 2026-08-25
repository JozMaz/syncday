import type { ReactNode } from 'react';
import { useTheme } from '@/theme';
import { Column } from './Stack';
import { Text } from './Text';

interface Props {
  title?: string;
  footer?: string;
  children: ReactNode;
}

export function Section({ title, footer, children }: Props) {
  const theme = useTheme();
  const sideInset = { paddingHorizontal: theme.spacing.xs };

  return (
    <Column gap="sm">
      {title ? (
        <Text variant="caption" color="tertiary" style={sideInset}>
          {title.toUpperCase()}
        </Text>
      ) : null}

      {children}

      {footer ? (
        <Text variant="caption" color="tertiary" style={sideInset}>
          {footer}
        </Text>
      ) : null}
    </Column>
  );
}
