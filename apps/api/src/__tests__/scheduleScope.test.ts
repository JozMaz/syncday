import { and, eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { groupMembers } from '../db/schema';
import {
  activityRow,
  call,
  db,
  makeActor,
  makeGroup,
  push,
  resetSync,
  ruleRow,
  type Actor,
} from './support/sync';

let owner: Actor;
let member: Actor;

beforeAll(async () => {
  owner = await makeActor('Owner', 'pro');
  member = await makeActor('Member');
});

beforeEach(resetSync);

async function leave(groupId: string, actor: Actor) {
  await db
    .update(groupMembers)
    .set({ deletedAt: new Date() })
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, actor.id)));
}

describe('/v1/schedule and /v1/activities', () => {
  it('drop what the caller left behind in a group they are no longer in', async () => {
    const group = await makeGroup(owner, [{ actor: member }]);
    const shared = activityRow({ groupId: group, name: 'Shared' });
    const own = activityRow({ name: 'Own' });
    await push(member, {
      activities: [shared, own],
      scheduleRules: [
        ruleRow({ groupId: group, title: 'Group', startDate: '2026-10-02', freq: 'none' }),
        ruleRow({ title: 'Personal', startDate: '2026-10-02', freq: 'none' }),
      ],
    });

    const titles = async () => {
      const response = await call('/v1/schedule?from=2026-10-02&to=2026-10-02', member);
      const body = (await response.json()) as { occurrences: { title: string | null }[] };
      return body.occurrences.map((occurrence) => occurrence.title).sort();
    };
    const names = async () =>
      ((await (await call('/v1/activities', member)).json()) as { name: string }[]).map((a) => a.name).sort();

    expect(await titles()).toEqual(['Group', 'Personal']);
    expect(await names()).toEqual(['Own', 'Shared']);

    await leave(group, member);
    expect(await titles()).toEqual(['Personal']);
    expect(await names()).toEqual(['Own']);
  });
});

describe('/v1/groups/:id/progress', () => {
  it('refuses a range longer than a year', async () => {
    const group = await makeGroup(owner);
    const response = await call(`/v1/groups/${group}/progress?from=2025-01-01&to=2026-06-01`, owner);
    expect(response.status).toBe(400);
    expect((await call(`/v1/groups/${group}/progress?from=2026-01-01&to=2026-06-01`, owner)).status).toBe(200);
  });
});
