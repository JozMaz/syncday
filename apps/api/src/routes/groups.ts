import { inviteExpiry, inviteLink, isEmail, newId, normaliseEmail } from '@scheduler/core';
import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createOpaqueToken, sha256Hex } from '../auth/tokens';
import { createDb } from '../db/client';
import { groupInvites, groupMembers, groups, users } from '../db/schema';
import { inBackground } from '../lib/background';
import { senderFor } from '../lib/email';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors';
import type { AppBindings } from '../lib/env';
import { loadMembership, requireMember, requireOwner } from '../lib/groupGuards';
import { assertCanCreateGroup, assertCanInvite, withOwnerPlans } from '../lib/groupLimits';
import { notifyInvitee } from '../lib/groupNotices';
import { fullNameOf } from '../lib/profile';

const createBody = z.object({ name: z.string().trim().min(1).max(60) });

const patchBody = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  eventPolicy: z.enum(['owner', 'editors', 'everyone']).optional(),
  workFrom: z.number().int().min(0).max(1439).nullable().optional(),
  workTo: z.number().int().min(0).max(1440).nullable().optional(),
});

const inviteBody = z.object({
  email: z.string().trim().min(3).max(200),
  role: z.enum(['editor', 'member']).optional(),
});

const roleBody = z.object({ role: z.enum(['editor', 'member']) });

export const groupRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .post('/', async (c) => {
    const body = createBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('A group needs a name');

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    await assertCanCreateGroup(db, userId);
    const id = newId();

    const [group] = await db
      .insert(groups)
      .values({ id, name: body.data.name, ownerId: userId })
      .returning();

    const [member] = await db
      .insert(groupMembers)
      .values({ id: newId(), groupId: id, userId, role: 'owner' })
      .returning();

    // Both rows go back so the app can show the group at once, rather than
    // waiting on a sync round that may already be in flight.
    const [stamped] = await withOwnerPlans(db, [group!]);
    return c.json({ group: stamped, member }, 201);
  })

  .patch('/:id', async (c) => {
    const body = patchBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid group payload');

    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    await requireOwner(db, groupId, c.get('user').id);

    const [updated] = await db
      .update(groups)
      .set({ ...body.data, updatedAt: new Date() })
      .where(eq(groups.id, groupId))
      .returning();

    return c.json(updated);
  })

  .delete('/:id', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    await requireOwner(db, groupId, c.get('user').id);
    const now = new Date();

    // Tombstones rather than a hard delete, so every device learns the group is
    // gone and purges its content on the next pull.
    await db
      .update(groups)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(groups.id, groupId));
    await db
      .update(groupMembers)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(groupMembers.groupId, groupId));

    return c.body(null, 204);
  })

  .post('/:id/leave', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    const userId = c.get('user').id;
    const { access } = await requireMember(db, groupId, userId);

    if (access.role === 'owner') {
      throw conflict('The owner cannot leave; delete the group instead');
    }

    const now = new Date();
    await db
      .update(groupMembers)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));

    return c.body(null, 204);
  })

  .patch('/:id/members/:userId', async (c) => {
    const body = roleBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid role');

    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    await requireOwner(db, groupId, c.get('user').id);

    const target = c.req.param('userId');
    const member = await loadMembership(db, groupId, target);
    if (!member) throw notFound('Member not found');
    if (member.role === 'owner') throw forbidden('The owner keeps their role');

    const [updated] = await db
      .update(groupMembers)
      .set({ role: body.data.role, updatedAt: new Date() })
      .where(eq(groupMembers.id, member.id))
      .returning();

    return c.json(updated);
  })

  .delete('/:id/members/:userId', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    await requireOwner(db, groupId, c.get('user').id);

    const target = c.req.param('userId');
    const member = await loadMembership(db, groupId, target);
    if (!member) throw notFound('Member not found');
    if (member.role === 'owner') throw forbidden('The owner cannot be removed');

    const now = new Date();
    await db
      .update(groupMembers)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(groupMembers.id, member.id));

    return c.body(null, 204);
  })

  .get('/:id/invites', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    await requireOwner(db, groupId, c.get('user').id);

    const rows = await db
      .select({
        id: groupInvites.id,
        email: groupInvites.email,
        role: groupInvites.role,
        status: groupInvites.status,
        expiresAt: groupInvites.expiresAt,
        createdAt: groupInvites.createdAt,
      })
      .from(groupInvites)
      .where(and(eq(groupInvites.groupId, groupId), eq(groupInvites.status, 'pending')));

    return c.json({ invites: rows });
  })

  .post('/:id/invites', async (c) => {
    const body = inviteBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('An invitation needs an email address');

    const email = normaliseEmail(body.data.email);
    if (!isEmail(email)) throw badRequest('That does not look like an email address');

    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    const userId = c.get('user').id;
    const { group } = await requireOwner(db, groupId, userId);

    const [alreadyIn] = await db
      .select({ id: groupMembers.id })
      .from(groupMembers)
      .innerJoin(users, eq(users.id, groupMembers.userId))
      .where(
        and(
          eq(groupMembers.groupId, groupId),
          eq(users.email, email),
          isNull(groupMembers.deletedAt),
        ),
      )
      .limit(1);

    if (alreadyIn) throw conflict('That person is already in the group');
    await assertCanInvite(db, group, email);

    // A second invitation to the same address replaces the first, so a resend
    // cannot leave two live tokens behind.
    await db
      .update(groupInvites)
      .set({ status: 'revoked', updatedAt: new Date() })
      .where(
        and(
          eq(groupInvites.groupId, groupId),
          eq(groupInvites.email, email),
          eq(groupInvites.status, 'pending'),
        ),
      );

    const token = createOpaqueToken();
    const [invite] = await db
      .insert(groupInvites)
      .values({
        id: newId(),
        groupId,
        email,
        role: body.data.role ?? 'member',
        tokenHash: await sha256Hex(token),
        invitedBy: userId,
        expiresAt: inviteExpiry(),
      })
      .returning();

    const [inviter] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const inviterName = inviter ? fullNameOf(inviter) : null;
    const link = inviteLink(token, c.env.INVITE_LINK_SCHEME ?? 'scheduler');

    inBackground(
      c,
      notifyInvitee(db, c.env, { email, actorId: userId, groupName: group.name, inviterName }),
    );

    // Delivery is best-effort: the app always gets the link back and can send it
    // through the share sheet, which is the only route when no key is set.
    let emailed = false;
    try {
      await senderFor(c.env).sendInvite({
        to: email,
        groupName: group.name,
        invitedBy: inviterName,
        link,
      });
      emailed = Boolean(c.env.RESEND_API_KEY);
    } catch (error) {
      console.error('invite email failed', error);
    }

    return c.json(
      {
        invite: { id: invite!.id, email, role: invite!.role, expiresAt: invite!.expiresAt },
        link,
        emailed,
        groupName: group.name,
        invitedByName: inviterName,
      },
      201,
    );
  })

  .delete('/:id/invites/:inviteId', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    await requireOwner(db, groupId, c.get('user').id);

    await db
      .update(groupInvites)
      .set({ status: 'revoked', updatedAt: new Date() })
      .where(
        and(eq(groupInvites.id, c.req.param('inviteId')), eq(groupInvites.groupId, groupId)),
      );

    return c.body(null, 204);
  });
