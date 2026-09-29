import { NativeModules } from 'react-native';

const API_PORT = 8787;
const DEPLOYED_API_URL = 'https://scheduler-api.joz-maz-work.workers.dev';

/**
 * In development the API runs on the machine serving the bundle, so a phone
 * reaches it at the host the bundle came from; `localhost` would be the phone.
 */
function devApiUrl(): string {
  const scriptURL: string | undefined = NativeModules.SourceCode?.getConstants?.().scriptURL;
  const host = scriptURL?.match(/^https?:\/\/([^:/]+)/)?.[1];
  return `http://${host ?? 'localhost'}:${API_PORT}`;
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? (__DEV__ ? devApiUrl() : DEPLOYED_API_URL);

export const SYNC_ENABLED = process.env.EXPO_PUBLIC_SYNC_DISABLED !== '1';
