import { normaliseEmail } from '@scheduler/core';
import { authedRequest, request } from './client';
import type { Account } from './session';

/** Asks for the confirmation message again. Needs to be signed in. */
export function resendVerification() {
  return authedRequest<{ sent: boolean }>('/v1/auth/verify/send', { method: 'POST' });
}

/**
 * Opened from a link, which may well be on a device nobody is signed in on, so
 * this deliberately carries no session.
 */
export function verifyEmail(token: string) {
  return request<Account>('/v1/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

/** Always succeeds, whether or not the address has an account behind it. */
export function forgotPassword(email: string) {
  return request<null>('/v1/auth/password/forgot', {
    method: 'POST',
    body: JSON.stringify({ email: normaliseEmail(email) }),
  });
}

export function resetPassword(token: string, password: string) {
  return request<null>('/v1/auth/password/reset', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
}
