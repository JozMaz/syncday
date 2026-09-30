import { Platform } from 'react-native';
import { kv } from '@/storage/kv';
import { authedRequest } from './client';

const KEY = 'push.registeredToken';

/** The token the server was last told about, so a launch doesn't resend it. */
export function registeredPushToken(): string | null {
  return kv.get(KEY);
}

export async function savePushToken(token: string) {
  if (kv.get(KEY) === token) return;
  await authedRequest<null>('/v1/me/push-token', {
    method: 'PUT',
    body: JSON.stringify({ token, platform: Platform.OS }),
  });
  kv.set(KEY, token);
}

/** Signing out must stop this device receiving the account's notifications. */
export async function forgetPushToken() {
  const token = kv.get(KEY);
  if (!token) return;
  kv.remove(KEY);
  await authedRequest<null>('/v1/me/push-token', {
    method: 'DELETE',
    body: JSON.stringify({ token }),
  }).catch(() => undefined);
}
