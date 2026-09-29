import { useTheme } from '@/theme';
import { Icon, Pressable, Row } from '@/ui';

interface Props {
  paused: boolean;
  tint: string;
  onToggle: () => void;
  onSkip: () => void;
  onStop: () => void;
}

function RoundButton({
  symbol,
  size,
  fill,
  tint,
  onPress,
  trigger,
}: {
  symbol: string;
  size: number;
  fill: string;
  tint: string;
  onPress: () => void;
  trigger?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      haptic="medium"
      scaleOnPress
      dimOnPress={false}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={symbol} size={size * 0.36} tint={tint} weight="bold" effect="pop" trigger={trigger} />
    </Pressable>
  );
}

export function FocusControls({ paused, tint, onToggle, onSkip, onStop }: Props) {
  const theme = useTheme();

  return (
    <Row gap="xl" align="center" justify="center">
      <RoundButton symbol="xmark" size={56} fill={theme.color.surface} tint={theme.color.text} onPress={onStop} />
      <RoundButton
        symbol={paused ? 'play.fill' : 'pause.fill'}
        size={84}
        fill={tint}
        tint="#FFFFFF"
        onPress={onToggle}
        trigger={paused ? 'play' : 'pause'}
      />
      <RoundButton symbol="forward.end.fill" size={56} fill={theme.color.surface} tint={theme.color.text} onPress={onSkip} />
    </Row>
  );
}
