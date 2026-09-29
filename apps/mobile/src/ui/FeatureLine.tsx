import { useTheme } from '@/theme';
import { Icon } from './Icon';
import { ProBadge } from './ProBadge';
import { Row } from './Stack';
import { Text } from './Text';

interface Props {
  symbol: string;
  text: string;
  tint: string;
  pro?: boolean;
}

/** One benefit: an icon, a line of text, and a PRO pill when it is a paid one. */
export function FeatureLine({ symbol, text, tint, pro }: Props) {
  const theme = useTheme();

  return (
    <Row gap="sm" align="center">
      <Icon name={symbol} size={14} tint={tint} />
      <Text variant="callout" style={{ flex: 1, color: theme.color.text }}>
        {text}
      </Text>
      {pro ? <ProBadge /> : null}
    </Row>
  );
}
