import type { RsvpAnswer } from '@scheduler/core';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Pressable, Row, Text } from '@/ui';

const LOOK: Record<RsvpAnswer, { symbol: string; colour: 'green' | 'amber' | 'red' }> = {
  going: { symbol: 'checkmark.circle.fill', colour: 'green' },
  maybe: { symbol: 'questionmark.circle.fill', colour: 'amber' },
  no: { symbol: 'xmark.circle.fill', colour: 'red' },
};

interface Props {
  answer: RsvpAnswer;
  selected: boolean;
  count: number;
  onPress: () => void;
}

export function RsvpButton({ answer, selected, count, onPress }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(LOOK[answer].colour);

  return (
    <Pressable
      onPress={onPress}
      haptic="medium"
      scaleOnPress
      dimOnPress={false}
      style={{
        flex: 1,
        borderRadius: theme.radius.md,
        paddingVertical: 10,
        backgroundColor: selected ? ramp.base : ramp.soft,
        borderWidth: 1,
        borderColor: selected ? ramp.base : ramp.border,
      }}
    >
      <Row gap="xs" align="center" justify="center">
        <Icon
          name={LOOK[answer].symbol}
          size={15}
          tint={selected ? ramp.onBase : ramp.text}
          effect="bounce"
          trigger={selected}
        />
        <Text variant="callout" tint={selected ? ramp.onBase : ramp.text}>
          {`${t(`rsvp.${answer}`)} ${count > 0 ? count : ''}`.trim()}
        </Text>
      </Row>
    </Pressable>
  );
}
