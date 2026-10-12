import { newId } from '@syncday/core';
import { and, count, eq, gt, isNull } from 'drizzle-orm';
import { createOpaqueToken, sha256Hex } from '../auth/tokens';
import type { Database } from '../db/client';
import { emailTokens, type EmailTokenKind, type EmailTokenRow } from '../db/schema';

const TTL_MINUTES: Record<EmailTokenKind, number> = {
  verify: 60 * 24,
  // Short, because anyone holding it can take the account over.
  reset: 60,
  email: 60 * 24,
};

/** At most this many links of one kind per account per hour, so nobody can mail-bomb an address. */
const MAX_PER_HOUR = 3;

export interface IssuedToken {
  token: string;
  expiresAt: Date;
}

/**
 * Issues a one-shot link token, retiring any earlier one of the same kind so a
 * resend cannot leave two live links behind. Null when the hourly cap is used up.
 */
export async function issueEmailToken(
  db: Database,
  userId: string,
  kind: EmailTokenKind,
  now: Date = new Date(),
  newEmail?: string,
): Promise<IssuedToken | null> {
  const [recent] = await db
    .select({ n: count() })
    .from(emailTokens)
    .where(
      and(
        eq(emailTokens.userId, userId),
        eq(emailTokens.kind, kind),
        gt(emailTokens.createdAt, new Date(now.getTime() - 3_600_000)),
      ),
    );
  if ((recent?.n ?? 0) >= MAX_PER_HOUR) return null;

  await db
    .update(emailTokens)
    .set({ usedAt: now })
    .where(and(eq(emailTokens.userId, userId), eq(emailTokens.kind, kind), isNull(emailTokens.usedAt)));

  const token = createOpaqueToken();
  const expiresAt = new Date(now.getTime() + TTL_MINUTES[kind] * 60_000);

  await db.insert(emailTokens).values({
    id: newId(),
    userId,
    kind,
    tokenHash: await sha256Hex(token),
    newEmail,
    expiresAt,
  });

  return { token, expiresAt };
}

/**
 * Returns the row only if it is the right kind, unused, unexpired and, when
 * `forUserId` is given, issued to that account.
 */
export async function claimEmailToken(
  db: Database,
  token: string,
  kind: EmailTokenKind,
  forUserId?: string,
  now: Date = new Date(),
): Promise<EmailTokenRow | null> {
  const [row] = await db
    .select()
    .from(emailTokens)
    .where(eq(emailTokens.tokenHash, await sha256Hex(token)))
    .limit(1);

  if (!row || row.kind !== kind || row.usedAt || row.expiresAt <= now) return null;
  if (forUserId && row.userId !== forUserId) return null;

  // Marked used before anything acts on it, so a link cannot be spent twice.
  const claimed = await db
    .update(emailTokens)
    .set({ usedAt: now })
    .where(and(eq(emailTokens.id, row.id), isNull(emailTokens.usedAt)))
    .returning();

  return claimed.length > 0 ? row : null;
}
