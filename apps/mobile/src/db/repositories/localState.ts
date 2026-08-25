import { eq } from 'drizzle-orm';
import { db } from '../client';
import { shouldWipeFor } from '../ownership';
import { activities, localState } from '../schema';
import { seedDefaultActivities } from './activities';
import { wipeLocalData } from './groups';
import { ensureSettings } from './settings';

const OWNER = 'dataOwner';

export async function readDataOwner(): Promise<string | null> {
  const [row] = await db
    .select({ value: localState.value })
    .from(localState)
    .where(eq(localState.key, OWNER))
    .limit(1);
  return row?.value ?? null;
}

export async function writeDataOwner(userId: string) {
  await db
    .insert(localState)
    .values({ key: OWNER, value: userId })
    .onConflictDoUpdate({ target: localState.key, set: { value: userId } });
}

/** Anything at all beyond an untouched install. */
export async function hasLocalData(): Promise<boolean> {
  const rows = await db.select({ id: activities.id }).from(activities).limit(1);
  return rows.length > 0;
}

/**
 * Hands the device to an account, clearing anything that belonged to a previous
 * one first. Returns whether it had to.
 */
export async function adoptLocalData(userId: string): Promise<boolean> {
  const [owner, populated] = await Promise.all([readDataOwner(), hasLocalData()]);

  const wipe = shouldWipeFor(owner, populated, userId);
  if (wipe) {
    await wipeLocalData();
    // The defaults are what a fresh account expects to find.
    await ensureSettings();
    await seedDefaultActivities();
  }

  await writeDataOwner(userId);
  return wipe;
}
