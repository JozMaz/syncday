import { useTheme } from '@/theme';
import { Icon } from './Icon';

/** Marks a row that leads somewhere, as iOS lists do. */
export function Chevron() {
  const theme = useTheme();
  return <Icon name="chevron.right" size={13} tint={theme.color.textTertiary} />;
}
