import * as Google from 'expo-auth-session/providers/google';
import { useEffect, useRef, useState } from 'react';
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

const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

interface Props {
  onToken: (idToken: string) => void;
  onError?: (message: string) => void;
}

/**
 * `useAuthRequest` performs the code exchange itself and fills the identity
 * token into the result, so there is nothing to exchange here — doing it again
 * spends an authorization code Google has already redeemed, which comes back as
 * `invalid_grant` after an otherwise successful sign-in.
 */
function ConfiguredGoogleButton({
  clientId,
  onToken,
  onError,
}: Props & { clientId: string }) {
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId,
    iosClientId: clientId,
  });

  const [pending, setPending] = useState(false);
  // The parent re-renders as sign-in progresses, which would otherwise run this
  // effect again for a result that has already been handled.
  const handled = useRef<unknown>(null);

  useEffect(() => {
    if (!response || handled.current === response) return;

    if (response.type === 'error') {
      handled.current = response;
      onError?.(response.error?.message ?? t('account.googleFailed'));
      return;
    }

    if (response.type !== 'success') return;

    // Populated once the provider's own exchange resolves; until then the
    // result is the raw redirect and there is nothing to hand over yet.
    const idToken = response.authentication?.idToken ?? response.params.id_token;
    if (!idToken) return;

    handled.current = response;
    onToken(idToken);
  }, [response, onToken, onError]);

  const theme = useTheme();
  const surface = SURFACE[theme.scheme];
  const disabled = !request || pending;

  return (
    <Pressable
      disabled={disabled}
      haptic="light"
      onPress={() => {
        setPending(true);
        // Released when the browser closes rather than when a token arrives, so
        // an exchange that fails inside the provider cannot leave the button
        // disabled with nothing to show for it.
        void promptAsync().finally(() => setPending(false));
      }}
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
        <Image
          source={LOGO}
          style={{ width: LOGO_SIZE, height: LOGO_SIZE }}
          resizeMode="contain"
        />
        <Text variant="headline" tint={surface.label} style={{ fontSize: 19 }}>
          {t('account.continueWithGoogle')}
        </Text>
      </Row>
    </Pressable>
  );
}

/**
 * Renders nothing until a Google client id is configured for the build. The
 * inner component exists so the auth-request hook never runs with an empty id.
 */
export function GoogleButton({ onToken, onError }: Props) {
  if (!CLIENT_ID) return null;
  return <ConfiguredGoogleButton clientId={CLIENT_ID} onToken={onToken} onError={onError} />;
}
