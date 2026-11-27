import { eq } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groups, users } from '../db/schema';
import { fetchEntitlement, type Entitlement } from './revenuecat';
import { isPro, type Plan } from '@syncday/core';

/**
 * Stores what RevenueCat says the account has now. Its groups are touched so
 * members pull them again and learn the owner's new plan. Only a tester's
 * account may be lifted by a sandbox purchase.
 */
export async function syncPlanFromRevenueCat(
  db: Database,
  secretKey: string,
  userId: string,
): Promise<Entitlement> {
  const [account] = await db.select({ tester: users.excludedFromStats }).from(users).where(eq(users.id, userId));
  const entitlement = await fetchEntitlement(secretKey, userId, { allowSandbox: account?.tester ?? false });
  const now = new Date();
  await db
    .update(users)
    .set({
      plan: entitlement.plan,
      planExpiresAt: entitlement.expiresAt,
      planSource: entitlement.source,
      updatedAt: now,
    })
    .where(eq(users.id, userId));
  await db.update(groups).set({ updatedAt: now }).where(eq(groups.ownerId, userId));
  return entitlement;
}

/**
 * A renewal's webhook lands around the old expiry, and in the sandbox a month
 * lasts five minutes, so a renewing plan gets this long before it lapses.
 */
export const RENEWAL_GRACE_MS = 15 * 60_000;

/** A paid plan counts only until it lapses, whatever the row still says. */
export function effectivePlan(user: { plan: Plan; planExpiresAt: Date | null }, now = Date.now()): Plan {
  if (!isPro(user.plan)) return 'free';
  return user.planExpiresAt && user.planExpiresAt.getTime() + RENEWAL_GRACE_MS <= now ? 'free' : user.plan;
}
