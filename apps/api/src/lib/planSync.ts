import { eq } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groups, users } from '../db/schema';
import { fetchEntitlement, type Entitlement } from './revenuecat';

/**
 * Stores what RevenueCat says the account has now. Its groups are touched so
 * members pull them again and learn the owner's new plan.
 */
export async function syncPlanFromRevenueCat(
  db: Database,
  secretKey: string,
  userId: string,
): Promise<Entitlement> {
  const entitlement = await fetchEntitlement(secretKey, userId);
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

/** Pro counts only until it lapses, whatever the row still says. */
export function effectivePlan(user: { plan: 'free' | 'pro'; planExpiresAt: Date | null }): 'free' | 'pro' {
  if (user.plan !== 'pro') return 'free';
  return user.planExpiresAt && user.planExpiresAt.getTime() <= Date.now() ? 'free' : 'pro';
}
