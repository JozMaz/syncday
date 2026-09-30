import type { PlanSource } from '../db/schema';

export const PRO_ENTITLEMENT = 'pro';

export const SUBSCRIBERS_API = 'https://api.revenuecat.com/v1/subscribers';

export interface Entitlement {
  plan: 'free' | 'pro';
  expiresAt: Date | null;
  source: PlanSource | null;
}

interface SubscriberResponse {
  subscriber?: {
    entitlements?: Record<
      string,
      { expires_date: string | null; product_identifier?: string } | undefined
    >;
    subscriptions?: Record<string, { period_type?: string } | undefined>;
  };
}

const FREE: Entitlement = { plan: 'free', expiresAt: null, source: null };

/** RevenueCat names a granted entitlement's product `rc_promo_…`; a trial shows in its period type. */
function sourceOf(body: SubscriberResponse, productId: string | undefined): PlanSource {
  if (productId?.startsWith('rc_promo')) return 'promo';
  const period = productId ? body.subscriber?.subscriptions?.[productId]?.period_type : undefined;
  return period === 'trial' ? 'trial' : 'store';
}

/**
 * Reads the entitlement back from RevenueCat instead of trusting the event:
 * webhooks can arrive late or out of order, and this answer is always current.
 */
export async function fetchEntitlement(
  secretKey: string,
  appUserId: string,
  now = new Date(),
): Promise<Entitlement> {
  const response = await fetch(`${SUBSCRIBERS_API}/${encodeURIComponent(appUserId)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  if (!response.ok) throw new Error(`RevenueCat answered ${response.status}`);

  const body = (await response.json()) as SubscriberResponse;
  const entitlement = body.subscriber?.entitlements?.[PRO_ENTITLEMENT];
  if (!entitlement) return FREE;

  const expiresAt = entitlement.expires_date ? new Date(entitlement.expires_date) : null;
  const active = expiresAt === null || expiresAt.getTime() > now.getTime();
  if (!active) return FREE;
  return { plan: 'pro', expiresAt, source: sourceOf(body, entitlement.product_identifier) };
}

/** Compares without leaking, through timing, how much of the secret matched. */
export function secretsMatch(given: string | undefined, expected: string): boolean {
  if (given === undefined) return false;
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
