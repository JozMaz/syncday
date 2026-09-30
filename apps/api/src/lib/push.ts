import { inArray } from 'drizzle-orm';
import type { Database } from '../db/client';
import { pushTokens } from '../db/schema';
import type { Env } from './env';
import { buildMessages, chunk, sendBatch, type PushMessage } from './expoPush';

export type { PushMessage } from './expoPush';

/**
 * Best-effort by design: a push is a nudge on top of sync, so nothing here may
 * fail the request that triggered it. Tokens Expo reports as unregistered are
 * dropped, so an uninstalled app stops being sent to.
 */
export async function notifyUsers(
  db: Database,
  env: Pick<Env, 'EXPO_ACCESS_TOKEN'>,
  userIds: string[],
  message: PushMessage,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  try {
    if (userIds.length === 0) return;
    const targets = await db
      .select({ token: pushTokens.token, platform: pushTokens.platform })
      .from(pushTokens)
      .where(inArray(pushTokens.userId, [...new Set(userIds)]));
    if (targets.length === 0) return;

    const dead: string[] = [];
    for (const batch of chunk(buildMessages(targets, message))) {
      try {
        dead.push(...(await sendBatch(batch, env.EXPO_ACCESS_TOKEN, fetcher)));
      } catch (error) {
        console.error('push batch failed', error);
      }
    }

    if (dead.length > 0) await db.delete(pushTokens).where(inArray(pushTokens.token, dead));
  } catch (error) {
    console.error('push failed', error);
  }
}
