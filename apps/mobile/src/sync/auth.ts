import {
  newId,
  normaliseEmail,
  toRegistrationPayload,
  type RegistrationInput,
} from '@scheduler/core';
import * as AppleAuthentication from 'expo-apple-authentication';
import Storage from 'expo-sqlite/kv-store';
import { adoptLocalData } from '@/db';
import { request } from './client';
import { duringAccountSwitch } from './engine';
import { resetCursor } from './cursor';
import { forgetPushToken } from './pushTokens';
import { clearAccount, writeAccount, type Account } from './session';
import { clearTokens, readTokens, writeTokens } from './tokens';

export type AccountUser = Account;

interface SessionResponse {
  accessToken: string;
  refreshToken: string;
  user: AccountUser;
}

const DEVICE_KEY = 'auth.device';

/** Stable per install: the server ties refresh-token families to it. */
async function deviceId(): Promise<string> {
  const existing = await Storage.getItem(DEVICE_KEY);
  if (existing) return existing;

  const created = newId();
  await Storage.setItem(DEVICE_KEY, created);
  return created;
}

async function establish(path: string, body: Record<string, unknown>): Promise<AccountUser> {
  const session = await request<SessionResponse>(path, {
    method: 'POST',
    body: JSON.stringify({ ...body, deviceId: await deviceId() }),
  });

  return duringAccountSwitch(async () => {
    // The identity moves first. A sync that slips through afterwards is at
    // worst redundant; one that ran before would carry the outgoing account's
    // tokens.
    await writeTokens(session);
    await writeAccount(session.user);
    // A fresh account starts from an empty cursor so the first pull is complete.
    await resetCursor();

    // Asked of the database rather than of app storage: the two can be cleared
    // separately, and a schedule with no record of whose it is must not be
    // handed to whoever signs in next.
    await adoptLocalData(session.user.id);
    return session.user;
  });
}

export async function isAppleSignInAvailable(): Promise<boolean> {
  return AppleAuthentication.isAvailableAsync();
}

export async function signInWithApple(): Promise<AccountUser | null> {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (!credential.identityToken) return null;

    // Apple hands the name over on the first authorization only, so it has to be
    // forwarded now or it is lost for good.
    return await establish('/v1/auth/apple', {
      identityToken: credential.identityToken,
      firstName: credential.fullName?.givenName ?? undefined,
      lastName: credential.fullName?.familyName ?? undefined,
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
}

export async function signInWithGoogleToken(idToken: string): Promise<AccountUser> {
  return establish('/v1/auth/google', { idToken });
}

/** Creating an account with an address; Apple and Google have no separate step. */
export async function registerWithEmail(input: RegistrationInput): Promise<AccountUser> {
  return establish('/v1/auth/register', toRegistrationPayload(input));
}

export async function signInWithEmail(email: string, password: string): Promise<AccountUser> {
  return establish('/v1/auth/login', { email: normaliseEmail(email), password });
}

export async function signOut() {
  await forgetPushToken();
  const tokens = await readTokens();
  if (tokens) {
    await request('/v1/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    }).catch(() => undefined);
  }
  await clearTokens();
  await clearAccount();
  await resetCursor();
}

export async function isSignedIn(): Promise<boolean> {
  try {
    return (await readTokens()) !== null;
  } catch {
    return false;
  }
}

export { readAccount } from './session';
