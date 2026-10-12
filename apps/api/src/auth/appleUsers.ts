import { newId, normaliseEmail } from '@syncday/core';
import { eq } from 'drizzle-orm';
import type { Database } from '../db/client';
import { users, type UserRow } from '../db/schema';
import { conflict } from '../lib/errors';
import { byEmail } from '../lib/users';
import type { ProviderIdentity } from './providers';

/** Only ever fills blanks: a name the person edited in the app is never undone. */
function missingProfileFields(existing: UserRow, identity: ProviderIdentity) {
  const patch: Partial<UserRow> = {};
  if (!existing.firstName && identity.firstName) patch.firstName = identity.firstName;
  if (!existing.lastName && identity.lastName) patch.lastName = identity.lastName;
  if (!existing.email && identity.email) patch.email = identity.email;
  // Apple vouching for the very address on file is proof enough; a different
  // or unchecked one is not.
  const sameAddress =
    identity.email && normaliseEmail(identity.email) === normaliseEmail(existing.email ?? identity.email);
  if (!existing.emailVerified && identity.emailVerified && sameAddress) patch.emailVerified = true;
  return patch;
}

const takenMessage =
  'This email already has a Syncday account. Sign in with your email and password, or reset the password.';

/**
 * Finds or creates the account for an Apple identity. An address that already
 * belongs to another account is never linked automatically: that would hand
 * whoever controls the Apple ID somebody else's schedule.
 */
export async function upsertAppleUser(db: Database, identity: ProviderIdentity): Promise<UserRow> {
  const [existing] = await db.select().from(users).where(eq(users.appleSub, identity.subject)).limit(1);
  if (existing) {
    if (existing.deletedAt) throw conflict('This account was deleted.');
    const patch = missingProfileFields(existing, identity);
    if (Object.keys(patch).length === 0) return existing;
    const [updated] = await db
      .update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, existing.id))
      .returning();
    return updated!;
  }

  if (identity.email) {
    const [holder] = await db.select({ id: users.id }).from(users).where(byEmail(identity.email)).limit(1);
    if (holder) throw conflict(takenMessage);
  }

  const [created] = await db
    .insert(users)
    .values({
      id: newId(),
      email: identity.email,
      firstName: identity.firstName,
      lastName: identity.lastName,
      emailVerified: identity.emailVerified,
      appleSub: identity.subject,
    })
    .onConflictDoNothing()
    .returning();
  if (created) return created;

  // Two taps at once: the other request created it a moment ago.
  const [raced] = await db.select().from(users).where(eq(users.appleSub, identity.subject)).limit(1);
  if (!raced) throw conflict(takenMessage);
  return raced;
}
