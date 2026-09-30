import { PRO_ENTITLEMENT, SUBSCRIBERS_API } from './revenuecat';

export const PROMO_DURATIONS = ['weekly', 'monthly', 'three_month', 'yearly', 'lifetime'] as const;

export type PromoDuration = (typeof PROMO_DURATIONS)[number];

async function call(secretKey: string, userId: string, action: string, body?: unknown) {
  const url = `${SUBSCRIBERS_API}/${encodeURIComponent(userId)}/entitlements/${PRO_ENTITLEMENT}/${action}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`RevenueCat answered ${response.status}`);
}

/** Pro handed out by hand. RevenueCat keeps it, so the app sees it like any other entitlement. */
export function grantPromo(secretKey: string, userId: string, duration: PromoDuration) {
  return call(secretKey, userId, 'promotional', { duration });
}

export function revokePromo(secretKey: string, userId: string) {
  return call(secretKey, userId, 'revoke_promotionals');
}
