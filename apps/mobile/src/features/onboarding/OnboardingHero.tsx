import { View } from 'react-native';
import { glow, type Ramp } from '@/theme';
import { Column, Icon, Text } from '@/ui';

interface Props {
  symbol: string;
  ramp: Ramp;
  title: string;
  body: string;
}

/** The big glowing symbol at the top of each onboarding step; it pops when it changes. */
export function OnboardingHero({ symbol, ramp, title, body }: Props) {
  return (
    <Column gap="sm" align="center">
      <View
        style={{
          width: 96,
          height: 96,
          borderRadius: 48,
          backgroundColor: ramp.base,
          alignItems: 'center',
          justifyContent: 'center',
          ...glow({ color: ramp.base, opacity: 0.45, radius: 20, offsetY: 10 }),
        }}
      >
        <Icon name={symbol} size={42} tint={ramp.onBase} effect="pop" trigger={symbol} />
      </View>
      <Text variant="display" align="center" style={{ fontSize: 28, lineHeight: 34 }}>
        {title}
      </Text>
      <Text variant="body" color="secondary" align="center">
        {body}
      </Text>
    </Column>
  );
}
