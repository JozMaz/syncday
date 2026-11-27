import type { Plan } from '@syncday/core';
import type { PlanSource } from '../db/schema';

export const PRO_ENTITLEMENT = 'pro';
/** Team products unlock this as well as Pro: groups of up to 50. */
export const TEAM_ENTITLEMENT = 'team';

export const SUBSCRIBERS_API = 'https://api.revenuecat.com/v1/subscribers';

export interface Entitlement {
  plan: Plan;
  expiresAt: Date | null;
  source: PlanSource | null;
}

interface SubscriberResponse {
  subscriber?: {
    entitlements?: Record<
      string,
      { expires_date: string | null; product_identifier?: string } | undefined
    >;
    subscriptions?: Record<string, { period_type?: string; is_sandbox?: boolean } | undefined>;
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
 * A purchase made in Apple's sandbox, from TestFlight or Xcode, was never paid
 * for, so it counts only for an account marked as a tester.
 */
export async function fetchEntitlement(
  secretKey: string,
  appUserId: string,
  { allowSandbox = false, now = new Date() }: { allowSandbox?: boolean; now?: Date } = {},
): Promise<Entitlement> {
  const response = await fetch(`${SUBSCRIBERS_API}/${encodeURIComponent(appUserId)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  if (!response.ok) throw new Error(`RevenueCat answered ${response.status}`);

  const body = (await response.json()) as SubscriberResponse;
  const active = (name: string) => {
    const entitlement = body.subscriber?.entitlements?.[name];
    if (!entitlement) return null;
    const product = entitlement.product_identifier;
    if (!allowSandbox && product && body.subscriber?.subscriptions?.[product]?.is_sandbox) return null;
    const expiresAt = entitlement.expires_date ? new Date(entitlement.expires_date) : null;
    return expiresAt === null || expiresAt.getTime() > now.getTime() ? { entitlement, expiresAt } : null;
  };
  const team = active(TEAM_ENTITLEMENT);
  const found = team ?? active(PRO_ENTITLEMENT);
  if (!found) return FREE;
  return {
    plan: team ? 'team' : 'pro',
    expiresAt: found.expiresAt,
    source: sourceOf(body, found.entitlement.product_identifier),
  };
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
