import { importPKCS8, SignJWT } from 'jose';
import type { Env } from './env';

export const APNS_PRODUCTION = 'https://api.push.apple.com';
export const APNS_SANDBOX = 'https://api.sandbox.push.apple.com';

/** How many devices are sent to at once. */
export const APNS_CONCURRENCY = 20;

export type ApnsEnv = Pick<Env, 'APNS_KEY' | 'APNS_KEY_ID' | 'APNS_TEAM_ID' | 'APNS_TOPIC'>;

export interface ApnsConfig {
  key: string;
  keyId: string;
  teamId: string;
  topic: string;
}

export interface PushMessage {
  title: string;
  /** English, for a device without the app's strings. */
  body: string;
  /**
   * The body as a key in the app's own strings with its values, so each device
   * shows it in its own language: members of one group need not share one.
   */
  localized?: { key: string; args: string[] };
  data?: Record<string, unknown>;
  /** Groups the notification with others of its kind in Notification Centre. */
  thread?: string;
  /** Picks the action buttons the app registered under this id. */
  category?: string;
}

/** Push stays off until all three APNs secrets are set, like email without Resend. */
export function apnsConfig(env: ApnsEnv): ApnsConfig | null {
  if (!env.APNS_KEY || !env.APNS_KEY_ID || !env.APNS_TEAM_ID) return null;
  return {
    key: pemFrom(env.APNS_KEY),
    keyId: env.APNS_KEY_ID,
    teamId: env.APNS_TEAM_ID,
    topic: env.APNS_TOPIC || 'com.josh.Syncday',
  };
}

/** A key pasted into a prompt can arrive with escaped newlines or stray whitespace around it. */
function pemFrom(raw: string): string {
  return raw.replace(/\\n/g, '\n').trim();
}

/** Whether the key signs at all, so a broken one is caught before anything relies on it. */
export async function canSign(config: ApnsConfig): Promise<boolean> {
  return providerToken(config).then(
    () => true,
    (error: unknown) => {
      console.error('the APNs key cannot sign', error);
      return false;
    },
  );
}

/**
 * The provider token APNs authenticates every request with. Apple accepts one
 * for up to an hour, and one notification run never takes that long, so each
 * run signs its own rather than caching one across requests.
 */
export async function providerToken(config: ApnsConfig, now = Date.now()): Promise<string> {
  const key = await importPKCS8(config.key, 'ES256');
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: config.keyId })
    .setIssuer(config.teamId)
    .setIssuedAt(Math.floor(now / 1000))
    .sign(key);
}

/** The app reads `type`, `groupId` and `ruleId` from the top level of the payload. */
export function buildPayload(message: PushMessage): string {
  return JSON.stringify({
    ...message.data,
    aps: {
      alert: {
        title: message.title,
        body: message.body,
        ...(message.localized && { 'loc-key': message.localized.key, 'loc-args': message.localized.args }),
      },
      sound: 'default',
      ...(message.thread && { 'thread-id': message.thread }),
      ...(message.category && { category: message.category }),
    },
  });
}

export type Delivery = 'sent' | 'gone' | 'failed';

/**
 * Sends to one device. A build installed from Xcode holds a sandbox token,
 * which production refuses as a bad token, so that answer is retried against
 * the sandbox before the token is written off.
 */
export async function deliver(
  token: string,
  payload: string,
  config: ApnsConfig,
  jwt: string,
  fetcher: typeof fetch = fetch,
  headers: Record<string, string> = {},
): Promise<Delivery> {
  for (const host of [APNS_PRODUCTION, APNS_SANDBOX]) {
    const response = await fetcher(`${host}/3/device/${token}`, {
      method: 'POST',
      headers: {
        authorization: `bearer ${jwt}`,
        'apns-topic': config.topic,
        'apns-push-type': 'alert',
        'apns-priority': '10',
        'content-type': 'application/json',
        ...headers,
      },
      body: payload,
    });
    if (response.ok) return 'sent';

    const { reason } = (await response.json().catch(() => ({}))) as { reason?: string };
    if (response.status === 410 || reason === 'Unregistered') return 'gone';
    if (reason === 'BadDeviceToken') {
      if (host === APNS_PRODUCTION) continue;
      return 'gone';
    }
    console.error('apns refused the push', response.status, reason);
    return 'failed';
  }
  return 'failed';
}
