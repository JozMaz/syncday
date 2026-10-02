import { inArray } from 'drizzle-orm';
import type { Database } from '../db/client';
import { pushTokens } from '../db/schema';
import {
  APNS_CONCURRENCY,
  apnsConfig,
  buildPayload,
  deliver,
  providerToken,
  type ApnsEnv,
  type PushMessage,
} from './apns';

export type { PushMessage } from './apns';
export type PushEnv = ApnsEnv;

/**
 * Best-effort by design: a push is a nudge on top of sync, so nothing here may
 * fail the request that triggered it. Tokens APNs reports as unregistered are
 * dropped, so an uninstalled app stops being sent to.
 */
export async function notifyUsers(
  db: Database,
  env: PushEnv,
  userIds: string[],
  message: PushMessage,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  try {
    const config = apnsConfig(env);
    if (!config || userIds.length === 0) return;
    const targets = await db
      .select({ token: pushTokens.token })
      .from(pushTokens)
      .where(inArray(pushTokens.userId, [...new Set(userIds)]));
    if (targets.length === 0) return;

    const jwt = await providerToken(config);
    const payload = buildPayload(message);
    const dead: string[] = [];
    for (let i = 0; i < targets.length; i += APNS_CONCURRENCY) {
      const batch = targets.slice(i, i + APNS_CONCURRENCY);
      const results = await Promise.all(
        batch.map(({ token }) =>
          deliver(token, payload, config, jwt, fetcher).catch((error: unknown) => {
            console.error('push failed for a device', error);
            return 'failed' as const;
          }),
        ),
      );
      results.forEach((result, index) => {
        if (result === 'gone') dead.push(batch[index]!.token);
      });
    }

    if (dead.length > 0) await db.delete(pushTokens).where(inArray(pushTokens.token, dead));
  } catch (error) {
    console.error('push failed', error);
  }
}
