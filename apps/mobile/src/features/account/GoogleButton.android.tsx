import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { useState } from 'react';
import { t } from '@/i18n';
import type { GoogleButtonProps } from './GoogleButton.types';
import { GoogleButtonFace } from './GoogleButtonFace';

/**
 * Android signs in through Credential Manager, which issues the identity token
 * for the web client: Google no longer redirects Android clients back through a
 * custom scheme, and the account picker it shows is the system's own.
 */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

export const GOOGLE_CONFIGURED = Boolean(WEB_CLIENT_ID);

let configured = false;

function configure(webClientId: string) {
  if (configured) return;
  GoogleSignin.configure({ webClientId });
  configured = true;
}

export function GoogleButton({ onToken, onError }: GoogleButtonProps) {
  const [pending, setPending] = useState(false);
  if (!WEB_CLIENT_ID) return null;

  const signIn = async () => {
    setPending(true);
    try {
      configure(WEB_CLIENT_ID);
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return;
      if (response.data.idToken) onToken(response.data.idToken);
      else onError?.(t('account.googleFailed'));
    } catch (error) {
      if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) return;
      onError?.(error instanceof Error ? error.message : t('account.googleFailed'));
    } finally {
      setPending(false);
    }
  };

  return <GoogleButtonFace disabled={pending} onPress={() => void signIn()} />;
}
