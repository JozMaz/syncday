import { useTheme } from '@/theme';
import type { SectionProps } from './Section.types';
import { Column } from './Stack';
import { Text } from './Text';

export function Section({ title, footer, children }: SectionProps) {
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
