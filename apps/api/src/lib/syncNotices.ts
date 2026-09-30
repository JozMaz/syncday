import { and, inArray, isNull } from 'drizzle-orm';
import type { Database } from '../db/client';
import { activities, groupMembers, groups, users } from '../db/schema';
import type { Env } from './env';
import { fullNameOf } from './profile';
import { notifyUsers, type PushMessage } from './push';

type Row = Record<string, unknown>;

/** Rows a sync push created inside a group; edits and tombstones never get here. */
export interface NewSharedRows {
  scheduleRules: Row[];
  groupNotes: Row[];
}

const NOTE_LIMIT = 120;

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const unique = (values: unknown[]) =>
  [...new Set(values.filter((value): value is string => typeof value === 'string'))];

function clip(value: string): string {
  return value.length > NOTE_LIMIT ? `${value.slice(0, NOTE_LIMIT - 1).trimEnd()}…` : value;
}

/**
 * Tells the rest of each group about new events and notes. A whole sync push is
 * handled with a fixed number of queries, however many rows or groups it
 * touched, so a device catching up after a week offline cannot fan out.
 */
export async function notifyNewShared(
  db: Database,
  env: Pick<Env, 'EXPO_ACCESS_TOKEN'>,
  authorId: string,
  rows: NewSharedRows,
): Promise<void> {
  try {
    const all = [...rows.scheduleRules, ...rows.groupNotes];
    if (all.length === 0) return;

    const groupIds = unique(all.map((row) => row.groupId));
    // A rule without a title of its own is shown under its activity's name.
    const activityIds = unique(
      rows.scheduleRules.filter((rule) => !text(rule.title)).map((rule) => rule.activityId),
    );

    const [groupRows, members, authors, named] = await Promise.all([
      db
        .select({ id: groups.id, name: groups.name })
        .from(groups)
        .where(and(inArray(groups.id, groupIds), isNull(groups.deletedAt))),
      db
        .select({ groupId: groupMembers.groupId, userId: groupMembers.userId })
        .from(groupMembers)
        .where(and(inArray(groupMembers.groupId, groupIds), isNull(groupMembers.deletedAt))),
      db.select().from(users).where(inArray(users.id, [authorId])),
      activityIds.length
        ? db
            .select({ id: activities.id, name: activities.name })
            .from(activities)
            .where(inArray(activities.id, activityIds))
        : Promise.resolve([]),
    ]);

    const groupName = new Map(groupRows.map((group) => [group.id, group.name]));
    const activityName = new Map(named.map((activity) => [activity.id, activity.name]));
    const author = (authors[0] && fullNameOf(authors[0])) ?? 'Someone';

    const recipients = (groupId: string) =>
      members
        .filter((member) => member.groupId === groupId && member.userId !== authorId)
        .map((member) => member.userId);

    const outgoing: { groupId: string; message: PushMessage }[] = [];

    for (const rule of rows.scheduleRules) {
      const groupId = rule.groupId as string;
      const name = groupName.get(groupId);
      if (!name) continue;
      const title =
        text(rule.title) ?? activityName.get(rule.activityId as string) ?? 'an event';
      outgoing.push({
        groupId,
        message: {
          title: name,
          body: `${author} added ${title}`,
          data: { type: 'event', groupId, ruleId: rule.id },
        },
      });
    }

    for (const note of rows.groupNotes) {
      const groupId = note.groupId as string;
      const name = groupName.get(groupId);
      const body = text(note.text);
      if (!name || !body) continue;
      outgoing.push({
        groupId,
        message: { title: name, body: `${author}: ${clip(body)}`, data: { type: 'note', groupId } },
      });
    }

    for (const { groupId, message } of outgoing) {
      const to = recipients(groupId);
      if (to.length > 0) await notifyUsers(db, env, to, message);
    }
  } catch (error) {
    console.error('sync push notice failed', error);
  }
}
