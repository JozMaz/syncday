import { eq } from 'drizzle-orm';
import type { Database } from '../db/client';
import { pushTokens } from '../db/schema';
import { apnsConfig, buildPayload, deliver, providerToken, type ApnsEnv } from '../lib/apns';
import { stillSignedIn } from './owner';
import { EXPIRE_AFTER_MS, type Reminder, type ReminderPlan } from './plan';

/** `stop` means the device is no longer reachable or no longer the account's. */
export type SendOutcome = 'continue' | 'stop';

/**
 * Sends reminders that fell due. Each goes out under its slot as the collapse
 * id, so the phone replaces the previous one in that slot rather than adding.
 */
export async function sendReminders(
  db: Database,
  env: ApnsEnv,
  plan: ReminderPlan,
  due: Reminder[],
  fetcher: typeof fetch = fetch,
): Promise<SendOutcome> {
  const config = apnsConfig(env);
  if (!config || !(await ownedOrUnknown(db, plan))) return 'stop';
  // A key that stopped working loses these, but must not hold up the ones after them.
  const jwt = await providerToken(config).catch((error: unknown) => {
    console.error('the APNs key cannot sign', error);
    return null;
  });
  if (!jwt) return 'continue';
  for (const item of due) {
    const payload = buildPayload({
      title: item.title,
      body: item.body,
      thread: item.thread,
      category: item.category,
      data: { ...item.data, slot: item.slot },
    });
    const headers = {
      'apns-collapse-id': item.slot,
      'apns-expiration': String(Math.floor((item.fireAt + EXPIRE_AFTER_MS) / 1000)),
    };
    const result = await deliver(plan.token, payload, config, jwt, fetcher, headers).catch((error: unknown) => {
      console.error('reminder push failed', error);
      return 'failed' as const;
    });
    if (result === 'gone') {
      await db
        .delete(pushTokens)
        .where(eq(pushTokens.token, plan.token))
        .catch((error: unknown) => console.error('could not drop a dead push token', error));
      return 'stop';
    }
  }
  return 'continue';
}

/** A database that cannot answer is no reason to miss a reminder. */
async function ownedOrUnknown(db: Database, plan: ReminderPlan): Promise<boolean> {
  try {
    return await stillSignedIn(db, plan);
  } catch (error) {
    console.error('reminder owner check failed', error);
    return true;
  }
}
