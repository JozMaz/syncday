import { isInviteUsable, newId, normaliseEmail } from '@scheduler/core';
import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { sha256Hex } from '../auth/tokens';
import { createDb, type Database } from '../db/client';
import { groupInvites, groupMembers, groups, users, type GroupInviteRow } from '../db/schema';
import { inBackground } from '../lib/background';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors';
import type { AppBindings } from '../lib/env';
import { assertCanJoin } from '../lib/groupLimits';
import { notifyJoined } from '../lib/groupNotices';
import { fullNameOf } from '../lib/profile';

const acceptBody = z.object({ token: z.string().min(8) });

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

/**
 * Joining is idempotent: a second acceptance re-uses the existing membership
 * rather than adding a duplicate row or failing on the unique index. Returns
 * whether a seat was newly taken, so the owner only hears about real arrivals.
 */
async function join(db: Database, invite: GroupInviteRow, userId: string): Promise<boolean> {
  const [existing] = await db
    .select()
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, invite.groupId), eq(groupMembers.userId, userId)))
    .limit(1);

  const now = new Date();

  // Anyone already in walks straight through; only a new seat is counted.
  const arriving = !existing || Boolean(existing.deletedAt);
  if (arriving) {
    const [group] = await db.select().from(groups).where(eq(groups.id, invite.groupId)).limit(1);
    if (!group || group.deletedAt) throw notFound('That group no longer exists');
    await assertCanJoin(db, group);
  }

  if (existing) {
    await db
      .update(groupMembers)
      .set({ deletedAt: null, role: existing.role === 'owner' ? 'owner' : invite.role, updatedAt: now })
      .where(eq(groupMembers.id, existing.id));
  } else {
    await db.insert(groupMembers).values({
      id: newId(),
      groupId: invite.groupId,
      userId,
      role: invite.role,
    });
  }

  await db
    .update(groupInvites)
    .set({ status: 'accepted', acceptedBy: userId, updatedAt: now })
    .where(eq(groupInvites.id, invite.id));

  return arriving;
}

async function describe(db: Database, invite: GroupInviteRow) {
  const [group] = await db.select().from(groups).where(eq(groups.id, invite.groupId)).limit(1);
  const [inviter] = await db.select().from(users).where(eq(users.id, invite.invitedBy)).limit(1);

  return {
    id: invite.id,
    groupId: invite.groupId,
    groupName: group?.name ?? 'Shared schedule',
    email: invite.email,
    invitedByName: inviter ? fullNameOf(inviter) : null,
    role: invite.role,
    status: invite.status,
    expiresAt: invite.expiresAt.toISOString(),
    createdAt: invite.createdAt.toISOString(),
  };
}

export const inviteRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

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

    return c.json({ invites: await Promise.all(usable.map((invite) => describe(db, invite))) });
  })

  /** Opened from a share link; the token is proof enough on its own. */
  .post('/accept', async (c) => {
    const body = acceptBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('An invitation token is required');

    const db = createDb(c.env.DATABASE_URL);
    const [invite] = await db
      .select()
      .from(groupInvites)
      .where(eq(groupInvites.tokenHash, await sha256Hex(body.data.token)))
      .limit(1);

    if (!invite) throw notFound('That invitation does not exist');
    if (!isInviteUsable({ status: invite.status, expiresAt: invite.expiresAt.toISOString() })) {
      throw conflict('That invitation has expired or was already used');
    }

    const userId = c.get('user').id;
    if (await join(db, invite, userId)) {
      inBackground(c, notifyJoined(db, c.env, invite.groupId, userId));
    }
    return c.json(await describe(db, { ...invite, status: 'accepted' }));
  })

  /** Accepted from the in-app list, where the address itself is the proof. */
  .post('/:id/accept', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;

    const [invite] = await db
      .select()
      .from(groupInvites)
      .where(eq(groupInvites.id, c.req.param('id')))
      .limit(1);

    if (!invite) throw notFound('That invitation does not exist');

    const email = await currentEmail(db, userId);
    if (!email || email !== invite.email) throw forbidden('That invitation is for someone else');
    if (!isInviteUsable({ status: invite.status, expiresAt: invite.expiresAt.toISOString() })) {
      throw conflict('That invitation has expired or was already used');
    }

    if (await join(db, invite, userId)) {
      inBackground(c, notifyJoined(db, c.env, invite.groupId, userId));
    }
    return c.json(await describe(db, { ...invite, status: 'accepted' }));
  })

  .post('/:id/decline', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const email = await currentEmail(db, c.get('user').id);
    if (!email) throw forbidden('That invitation is for someone else');

    await db
      .update(groupInvites)
      .set({ status: 'revoked', updatedAt: new Date() })
      .where(and(eq(groupInvites.id, c.req.param('id')), eq(groupInvites.email, email)));

    return c.body(null, 204);
  });
