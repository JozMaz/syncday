import { Image } from 'react-native';
import { useTheme } from '@/theme';
import { Row } from './Stack';
import { Text } from './Text';

export interface AvatarProps {
  initials: string;
  imageUrl?: string | null;
  size?: number;
  /** Disc colour. */
  tint?: string;
  /** Initials colour, when the disc is tinted strongly enough to need one. */
  textColor?: string;
}

/**
 * Initials on a tinted disc, with the provider's picture when there is one.
 * Shared by the group member list and the badge on a shared event.
 */
export function Avatar({ initials, imageUrl, size = 32, tint, textColor }: AvatarProps) {
  const theme = useTheme();
  const background = tint ?? theme.color.surfaceSunken;

  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  }

  return (
    <Row
      align="center"
      justify="center"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background,
      }}
    >
      <Text
        variant="caption"
        color={textColor ? 'inherit' : 'secondary'}
        tint={textColor}
        style={{ fontSize: Math.round(size * 0.38), fontWeight: '600' }}
      >
        {initials}
      </Text>
    </Row>
  );
}
