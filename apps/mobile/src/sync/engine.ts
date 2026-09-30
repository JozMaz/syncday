import { dropUnclaimedPresets } from "@/db";
import { ApiError } from "./client";
import { SYNC_ENABLED } from "./config";
import { readCursor } from "./cursor";
import { pullChanges } from "./pull";
import { pushChanges } from "./push";
import { readTokens } from "./tokens";

export type SyncOutcome =
  | { status: "ok"; pushed: number; pulled: number; rejected: number }
  | {
      status: "skipped";
      reason: "disabled" | "signed-out" | "in-flight" | "switching";
    }
  | {
      status: "failed";
      reason: "unauthorized" | "offline" | "error";
      message: string;
    };

let inFlight: Promise<SyncOutcome> | null = null;
let switching = false;

/**
 * Holds the sync loop still while the device changes hands.
 *
 * Clearing the database is itself a change the loop reacts to, and until the
 * new tokens are stored that round would run as the outgoing account — pulling
 * their schedule straight back onto the device that just erased it.
 */
export async function duringAccountSwitch<T>(
  action: () => Promise<T>,
): Promise<T> {
  switching = true;
  try {
    return await action();
  } finally {
    switching = false;
  }
}

function classify(error: unknown): SyncOutcome {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return {
        status: "failed",
        reason: "unauthorized",
        message: error.message,
      };
    }
    return { status: "failed", reason: "error", message: error.message };
  }
  const message = error instanceof Error ? error.message : String(error);
  return { status: "failed", reason: "offline", message };
}

/**
 * A device's first round for an account pulls before it pushes, so the
 * defaults it seeded on its own can yield to the ones the account already has.
 */
async function claimAccount() {
  if (await readCursor()) return;
  await pullChanges();
  await dropUnclaimedPresets();
}

/** Push before pull so local edits win a same-round race against the server. */
async function runSync(): Promise<SyncOutcome> {
  try {
    await claimAccount();
    const pushed = await pushChanges();
    const pulled = await pullChanges();
    return {
      status: "ok",
      pushed: pushed.sent,
      pulled: pulled.applied,
      rejected: pushed.rejected,
    };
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
  if (!SYNC_ENABLED) return { status: "skipped", reason: "disabled" };
  if (switching) return { status: "skipped", reason: "switching" };
  if (!(await hasSession())) return { status: "skipped", reason: "signed-out" };
  if (inFlight) return { status: "skipped", reason: "in-flight" };

  inFlight = runSync().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/**
 * Waits for a round already in flight before starting one of its own, so a
 * change made a moment ago is definitely included. `sync` on its own steps
 * aside for a running round, which would silently skip that change.
 */
export async function syncNow(): Promise<SyncOutcome> {
  const running = inFlight;
  if (running) await running.catch(() => undefined);
  return sync();
}
