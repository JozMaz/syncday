import { View } from 'react-native';
import { Row } from '@/ui';

interface Props {
  rounds: number;
  /** Rounds fully behind; the current one is drawn half-lit. */
  done: number;
  tint: string;
  track: string;
}

export function RoundDots({ rounds, done, tint, track }: Props) {
  return (
    <Row gap="sm" justify="center">
      {Array.from({ length: rounds }, (_, index) => (
        <View
          key={index}
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: index < done ? tint : track,
            opacity: index === done ? 0.6 : 1,
          }}
        />
      ))}
    </Row>
  );
}
