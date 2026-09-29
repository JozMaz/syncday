import { Image } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Pressable, Row, Text } from '@/ui';

const LOGO = require('../../../assets/google-logo.png');

const BUTTON_HEIGHT = 50;
/** Matched to the height of the Apple mark next to it, which measures 14pt. */
const LOGO_SIZE = 15;

/**
 * Google's own button colours, inverted against the Apple button above so the
 * two read as a pair rather than a repeat: white here when Apple is black.
 * The stroke is what Google's guidelines require of the white variant.
 */
const SURFACE = {
  light: { background: '#FFFFFF', label: '#1F1F1F', border: '#747775' },
  dark: { background: '#131314', label: '#E3E3E3', border: '#8E918F' },
} as const;

interface Props {
  disabled: boolean;
  onPress: () => void;
}

/** The branded "Continue with Google" button, whichever sign-in flow sits behind it. */
export function GoogleButtonFace({ disabled, onPress }: Props) {
  const theme = useTheme();
  const surface = SURFACE[theme.scheme];

  return (
    <Pressable
      disabled={disabled}
      haptic="light"
      onPress={onPress}
      style={{
        height: BUTTON_HEIGHT,
        borderRadius: theme.radius.md,
        backgroundColor: surface.background,
        borderWidth: 1,
        borderColor: surface.border,
        opacity: disabled ? 0.5 : 1,
        overflow: 'hidden',
      }}
    >
      <Row gap="sm" align="center" justify="center" style={{ flex: 1 }}>
        <Image source={LOGO} style={{ width: LOGO_SIZE, height: LOGO_SIZE }} resizeMode="contain" />
        <Text variant="headline" tint={surface.label} style={{ fontSize: 19 }}>
          {t('account.continueWithGoogle')}
        </Text>
      </Row>
    </Pressable>
  );
}
