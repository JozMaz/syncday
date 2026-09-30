import type { PushPlatform } from '../db/schema';

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/** Expo refuses a request carrying more than a hundred messages. */
export const EXPO_CHUNK_SIZE = 100;

export interface PushMessage {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export interface PushTarget {
  token: string;
  platform: PushPlatform;
}

export interface ExpoMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound: 'default';
  channelId?: string;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  details?: { error?: string };
}

/** Android drops a notification aimed at a channel the app never created. */
const ANDROID_CHANNEL = 'announcements';

export function buildMessages(targets: PushTarget[], message: PushMessage): ExpoMessage[] {
  return targets.map((target) => ({
    to: target.token,
    title: message.title,
    body: message.body,
    ...(message.data ? { data: message.data } : {}),
    sound: 'default',
    ...(target.platform === 'android' ? { channelId: ANDROID_CHANNEL } : {}),
  }));
}

export function chunk<T>(items: T[], size = EXPO_CHUNK_SIZE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Sends one batch and returns the tokens Expo says are gone for good. Tickets
 * come back in the order the messages went out, which is how each is matched
 * to its token.
 */
export async function sendBatch(
  messages: ExpoMessage[],
  accessToken: string | undefined,
  fetcher: typeof fetch = fetch,
): Promise<string[]> {
  const response = await fetcher(EXPO_PUSH_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(messages),
  });

  if (!response.ok) throw new Error(`Expo refused the push: ${response.status}`);

  const { data } = (await response.json()) as { data?: ExpoTicket[] };
  return (data ?? []).flatMap((ticket, i) =>
    ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered' && messages[i]
      ? [messages[i].to]
      : [],
  );
}
