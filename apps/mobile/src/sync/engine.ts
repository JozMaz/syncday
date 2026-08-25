import { ApiError } from './client';
import { SYNC_ENABLED } from './config';
import { pullChanges } from './pull';
import { pushChanges } from './push';
import { readTokens } from './tokens';

export type SyncOutcome =
  | { status: 'ok'; pushed: number; pulled: number }
  | { status: 'skipped'; reason: 'disabled' | 'signed-out' | 'in-flight' }
  | { status: 'failed'; reason: 'unauthorized' | 'offline' | 'error'; message: string };

let inFlight: Promise<SyncOutcome> | null = null;

function classify(error: unknown): SyncOutcome {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return { status: 'failed', reason: 'unauthorized', message: error.message };
    }
    return { status: 'failed', reason: 'error', message: error.message };
  }
  const message = error instanceof Error ? error.message : String(error);
  return { status: 'failed', reason: 'offline', message };
}

/** Push before pull so local edits win a same-round race against the server. */
async function runSync(): Promise<SyncOutcome> {
  try {
    const pushed = await pushChanges();
    const pulled = await pullChanges();
    return { status: 'ok', pushed: pushed.sent, pulled: pulled.applied };
  } catch (error) {
    return classify(error);
  }
}

/** Keychain reads can fail outright (locked device, missing entitlement). */
async function hasSession(): Promise<boolean> {
  try {
    return (await readTokens()) !== null;
  } catch {
    return false;
  }
}

export async function sync(): Promise<SyncOutcome> {
  if (!SYNC_ENABLED) return { status: 'skipped', reason: 'disabled' };
  if (!(await hasSession())) return { status: 'skipped', reason: 'signed-out' };
  if (inFlight) return { status: 'skipped', reason: 'in-flight' };

  inFlight = runSync().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
