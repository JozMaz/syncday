import * as Google from 'expo-auth-session/providers/google';
import { useEffect } from 'react';
import { FormRow } from '@/ui';

const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

interface Props {
  onToken: (idToken: string) => void;
}

function ConfiguredGoogleButton({ clientId, onToken }: Props & { clientId: string }) {
  const [, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId,
    iosClientId: clientId,
  });

  useEffect(() => {
    if (response?.type !== 'success') return;
    const idToken = response.params.id_token;
    if (idToken) onToken(idToken);
  }, [response, onToken]);

  return <FormRow label="Continue with Google" onPress={() => void promptAsync()} showChevron />;
}

/**
 * Renders nothing until a Google client id is configured for the build. The
 * inner component exists so the auth-request hook never runs with an empty id.
 */
export function GoogleButton({ onToken }: Props) {
  if (!CLIENT_ID) return null;
  return <ConfiguredGoogleButton clientId={CLIENT_ID} onToken={onToken} />;
}
