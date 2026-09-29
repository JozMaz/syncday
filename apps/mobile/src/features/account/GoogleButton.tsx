import * as Google from 'expo-auth-session/providers/google';
import { useEffect, useRef, useState } from 'react';
import { t } from '@/i18n';
import type { GoogleButtonProps } from './GoogleButton.types';
import { GoogleButtonFace } from './GoogleButtonFace';

const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

export const GOOGLE_CONFIGURED = Boolean(CLIENT_ID);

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
}: GoogleButtonProps & { clientId: string }) {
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

  return (
    <GoogleButtonFace
      disabled={!request || pending}
      onPress={() => {
        setPending(true);
        // Released when the browser closes rather than when a token arrives, so
        // an exchange that fails inside the provider cannot leave the button
        // disabled with nothing to show for it.
        void promptAsync().finally(() => setPending(false));
      }}
    />
  );
}

/**
 * Renders nothing until a Google client id is configured for the build. The
 * inner component exists so the auth-request hook never runs with an empty id.
 */
export function GoogleButton({ onToken, onError }: GoogleButtonProps) {
  if (!CLIENT_ID) return null;
  return <ConfiguredGoogleButton clientId={CLIENT_ID} onToken={onToken} onError={onError} />;
}
