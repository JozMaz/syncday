import { isInviteUsable, normaliseEmail } from '@syncday/core';
import { and, eq, isNull } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { sha256Hex } from '../auth/tokens';
import { createDb, type Database } from '../db/client';
import { groupInvites, groups, users, type GroupInviteRow } from '../db/schema';
import { inBackground } from '../lib/background';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors';
import type { AppBindings } from '../lib/env';
import { notifyJoined } from '../lib/groupNotices';
import { admit, claimInvite } from '../lib/inviteClaims';
import { describeInvite, previewInvite } from '../lib/invitePreview';
import { requireLiveAccount } from '../lib/liveAccount';

const tokenBody = z.object({ token: z.string().min(8) });

const USED = 'That invitation has expired or was already used';

/**
 * Only a verified address can claim an invitation. Invitations are addressed by
 * email, so honouring an unverified one would let anyone who signed up with
 * somebody else's address walk into their groups. A share link still works
 * either way — there the token itself is the proof.
 */
async function currentEmail(db: Database, userId: string): Promise<string | null> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user?.email || !user.emailVerified) return null;
  return normaliseEmail(user.email);
}

async function tokenHashOf(c: Context<AppBindings>): Promise<string> {
  const body = tokenBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) throw badRequest('An invitation token is required');
  return sha256Hex(body.data.token);
}

async function byTokenHash(db: Database, tokenHash: string) {
  const [invite] = await db
    .select()
    .from(groupInvites)
    .where(eq(groupInvites.tokenHash, tokenHash))
    .limit(1);
  return invite ?? null;
}

/** Why a claim found nothing, in the order the checks have always answered. */
async function refusal(db: Database, inviteId: string, email: string | null) {
  const [invite] = await db.select().from(groupInvites).where(eq(groupInvites.id, inviteId)).limit(1);
  if (!invite) return notFound('This invitation no longer exists');
  if (!email || email !== invite.email) return forbidden('This invitation was sent to a different email address');
  return conflict(USED);
}

async function join(c: Context<AppBindings>, db: Database, invite: GroupInviteRow) {
  const userId = c.get('user').id;
  if (await admit(db, invite, userId)) {
    inBackground(c, notifyJoined(db, c.env, invite.groupId, userId));
  }
  return c.json(await describeInvite(db, invite));
}

export const inviteRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)
  .use('*', requireLiveAccount)

  /** Everything addressed to the signed-in account's own verified address. */
  .get('/pending', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const email = await currentEmail(db, c.get('user').id);
    if (!email) return c.json({ invites: [] });

    const rows = await db
      .select()
      .from(groupInvites)
      .innerJoin(groups, eq(groups.id, groupInvites.groupId))
      .where(
        and(
          eq(groupInvites.email, email),
          eq(groupInvites.status, 'pending'),
          isNull(groups.deletedAt),
        ),
      );

    const usable = rows.map((row) => row.group_invites).filter((invite) =>
      isInviteUsable({ status: invite.status, expiresAt: invite.expiresAt.toISOString() }),
    );

    return c.json({ invites: await Promise.all(usable.map((invite) => describeInvite(db, invite))) });
  })

  /** What a share link leads to, so the app can ask before joining. Joins nothing. */
  .post('/inspect', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const invite = await byTokenHash(db, await tokenHashOf(c));
    const preview = invite ? await previewInvite(db, invite) : null;
    if (!preview) throw notFound(USED);
    return c.json(preview);
  })

  /** Opened from a share link; the token is proof enough on its own. */
  .post('/accept', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const tokenHash = await tokenHashOf(c);
    const invite = await claimInvite(db, eq(groupInvites.tokenHash, tokenHash), c.get('user').id);
    if (!invite) {
      throw (await byTokenHash(db, tokenHash))
        ? conflict(USED)
        : notFound('This invitation no longer exists');
    }
    return join(c, db, invite);
  })

  /** Accepted from the in-app list, where the address itself is the proof. */
  .post('/:id/accept', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const inviteId = c.req.param('id');
    const email = await currentEmail(db, userId);

    const invite = email
      ? await claimInvite(db, and(eq(groupInvites.id, inviteId), eq(groupInvites.email, email)), userId)
      : null;
    if (!invite) throw await refusal(db, inviteId, email);
    return join(c, db, invite);
  })

  .post('/:id/decline', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const email = await currentEmail(db, c.get('user').id);
    if (!email) throw forbidden('This invitation was sent to a different email address');

    await db
      .update(groupInvites)
      .set({ status: 'revoked', updatedAt: new Date() })
      .where(
        and(
          eq(groupInvites.id, c.req.param('id')),
          eq(groupInvites.email, email),
          eq(groupInvites.status, 'pending'),
        ),
      );

    return c.body(null, 204);
  });
