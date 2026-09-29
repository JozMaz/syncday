import type { Activity } from '@scheduler/core';
import { t } from '@/i18n';
import type { Ramp } from '@/theme';
import { Icon, Row, Text } from '@/ui';
import type { CardStyle } from './cardStyle';

interface Props {
  title: string | null;
  activity: Activity | undefined;
  ramp: Ramp;
  style: CardStyle;
}

export function CardTitleRow({ title, activity, ramp, style }: Props) {
  return (
    <Row gap="sm" align="center">
      {activity ? <Icon name={activity.symbol} size={16} tint={ramp.text} /> : null}
      <Text
        variant="headline"
        numberOfLines={1}
        style={{ flex: 1, textDecorationLine: style.struck ? 'line-through' : 'none' }}
      >
        {title ?? activity?.name ?? t('today.untitled')}
      </Text>
      {style.badge ? (
        <Icon name={style.badge} size={14} tint={ramp.base} effect="bounce" trigger={style.badge} />
      ) : null}
    </Row>
  );
}
