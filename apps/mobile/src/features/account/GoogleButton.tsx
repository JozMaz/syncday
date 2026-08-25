import { exchangeCodeAsync } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import { useEffect, useState } from 'react';
import { t } from '@/i18n';
import { FormRow } from '@/ui';

const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

interface Props {
  onToken: (idToken: string) => void;
  onError?: (message: string) => void;
}

/**
 * Google hands an installed app an authorization code, never an identity token
 * directly — `useIdTokenAuthRequest` only skips the exchange on web. The code is
 * swapped for tokens here, using the PKCE verifier the request generated, and it
 * is the `id_token` out of that exchange the server verifies.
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
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!response || !request) return;

    if (response.type === 'error') {
      onError?.(response.error?.message ?? t('account.googleFailed'));
      return;
    }
    if (response.type !== 'success') return;

    const code = response.params.code;
    if (!code) {
      onError?.(t('account.googleFailed'));
      return;
    }

    setBusy(true);
    void exchangeCodeAsync(
      {
        clientId,
        code,
        redirectUri: request.redirectUri,
        extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : {},
      },
      Google.discovery,
    )
      .then((tokens) => {
        if (tokens.idToken) onToken(tokens.idToken);
        else onError?.(t('account.googleNoToken'));
      })
      .catch((cause: unknown) => {
        onError?.(cause instanceof Error ? cause.message : String(cause));
      })
      .finally(() => setBusy(false));
  }, [response, request, clientId, onToken, onError]);

  return (
    <FormRow
      label={t('account.continueWithGoogle')}
      disabled={!request || busy}
      onPress={() => void promptAsync()}
      showChevron
    />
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
