import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { groupInvites, groups } from '../db/schema';
import app from '../index';
import {
  call,
  clearGroups,
  createGroup,
  db,
  env,
  invite,
  inviteStatus,
  makeActor,
  post,
  tokenFrom,
} from './support/groupApi';

const USED = 'That invitation has expired or was already used';

beforeEach(clearGroups);

describe('inspecting an invitation', () => {
  it('says what the link leads to without joining', async () => {
    const owner = await makeActor('Olga');
    const group = await createGroup(owner, 'Climbing');
    const guest = await makeActor('Guest');
    const { link, invite: created } = await invite(owner, group.id, guest.email);

    const response = await post('/v1/invites/inspect', guest, { token: tokenFrom(link) });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      groupName: 'Climbing',
      invitedByName: 'Olga',
      role: 'member',
      memberCount: 1,
    });
    expect(await inviteStatus(created.id)).toBe('pending');
  });

  it('gives one answer for a link that is unknown, used, revoked, expired or orphaned', async () => {
    const owner = await makeActor('Owner', 'pro');
    const guest = await makeActor('Guest');
    const group = await createGroup(owner);
    const inspect = async (token: string) => {
      const response = await post('/v1/invites/inspect', guest, { token });
      return { status: response.status, body: await response.json() };
    };
    const refused = { status: 404, body: { error: USED } };

    expect(await inspect('no-such-token-at-all')).toEqual(refused);

    const used = await invite(owner, group.id, guest.email);
    await post('/v1/invites/accept', guest, { token: tokenFrom(used.link) });
    expect(await inspect(tokenFrom(used.link))).toEqual(refused);

    const revoked = await invite(owner, group.id, 'revoked@example.com');
    await call(`/v1/groups/${group.id}/invites/${revoked.invite.id}`, owner, { method: 'DELETE' });
    expect(await inspect(tokenFrom(revoked.link))).toEqual(refused);

    const expired = await invite(owner, group.id, 'late@example.com');
    await db
      .update(groupInvites)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(groupInvites.id, expired.invite.id));
    expect(await inspect(tokenFrom(expired.link))).toEqual(refused);

    const orphan = await invite(owner, group.id, 'orphan@example.com');
    await db.update(groups).set({ deletedAt: new Date() }).where(eq(groups.id, group.id));
    expect(await inspect(tokenFrom(orphan.link))).toEqual(refused);
  });

  it('needs a signed-in account', async () => {
    const response = await app.request(
      '/v1/invites/inspect',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'whatever-token' }),
      },
      env,
    );
    expect(response.status).toBe(401);
  });
});
