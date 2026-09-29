import Constants from 'expo-constants';

const API_PORT = 8787;

/**
 * In development the API runs on the same machine as Metro, so a phone reaches
 * it at the address it already uses for Metro; `localhost` would be the phone.
 */
function devApiUrl(): string {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host || 'localhost'}:${API_PORT}`;
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? devApiUrl();

export const SYNC_ENABLED = process.env.EXPO_PUBLIC_SYNC_DISABLED !== '1';
