import { and, eq, gt, inArray, isNull, notInArray, or } from 'drizzle-orm';
import type { Database } from '../db/client';
import { activities, groupMembers, groupNotes, groups, users } from '../db/schema';
import { fullNameOf } from './profile';
import { notifyUsers, type PushEnv, type PushMessage } from './push';

type Row = Record<string, unknown>;

/** Rows a sync push created inside a group; edits and tombstones never get here. */
export interface NewSharedRows {
  scheduleRules: Row[];
  groupNotes: Row[];
}

const NOTE_LIMIT = 120;

/** A member hears about announcements in a group at most once in this window. */
export const NOTE_QUIET_MS = 60_000;

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const unique = (values: unknown[]) =>
  [...new Set(values.filter((value): value is string => typeof value === 'string'))];

function clip(value: string): string {
  return value.length > NOTE_LIMIT ? `${value.slice(0, NOTE_LIMIT - 1).trimEnd()}…` : value;
}

/**
 * Names for rules that have no title of their own, read only from the rule's
 * own group or the author's personal library, so a push can never reveal what
 * an activity is called somewhere the recipients cannot see.
 */
async function activityNames(db: Database, authorId: string, rules: Row[]) {
  const ids = unique(rules.filter((rule) => !text(rule.title)).map((rule) => rule.activityId));
  if (ids.length === 0) return () => undefined;

  const groupIds = unique(rules.map((rule) => rule.groupId));
  const found = await db
    .select({ id: activities.id, name: activities.name, groupId: activities.groupId })
    .from(activities)
    .where(
      and(
        inArray(activities.id, ids),
        or(
          groupIds.length > 0 ? inArray(activities.groupId, groupIds) : undefined,
          and(isNull(activities.groupId), eq(activities.userId, authorId)),
        ),
      ),
    );
  const byId = new Map(found.map((activity) => [activity.id, activity]));
  return (rule: Row) => {
    const activity = byId.get(rule.activityId as string);
    return activity && (activity.groupId === null || activity.groupId === rule.groupId)
      ? activity.name
      : undefined;
  };
}

/** Who wrote announcements in each group within the quiet window, besides this push. */
async function recentNoteAuthors(db: Database, notes: Row[]) {
  const groupIds = unique(notes.map((note) => note.groupId));
  if (groupIds.length === 0) return [];
  return db
    .select({ groupId: groupNotes.groupId, userId: groupNotes.userId })
    .from(groupNotes)
    .where(
      and(
        inArray(groupNotes.groupId, groupIds),
        notInArray(groupNotes.id, unique(notes.map((note) => note.id))),
        gt(groupNotes.updatedAt, new Date(Date.now() - NOTE_QUIET_MS)),
      ),
    );
}

function eventMessage(author: string, groupId: string, groupName: string, rules: Row[], title: string): PushMessage {
  const only = rules.length === 1 ? rules[0] : undefined;
  return {
    title: groupName,
    body: only ? `${author} added ${title}` : `${author} added ${rules.length} events`,
    localized: only
      ? { key: '%@ added %@', args: [author, title] }
      : { key: '%@ added %@ events', args: [author, String(rules.length)] },
    data: only ? { type: 'event', groupId, ruleId: only.id } : { type: 'event', groupId },
  };
}

function noteMessage(author: string, groupId: string, groupName: string, bodies: string[]): PushMessage {
  if (bodies.length === 1) return { title: groupName, body: `${author}: ${clip(bodies[0]!)}`, data: { type: 'note', groupId } };
  return {
    title: groupName,
    body: `${author} posted ${bodies.length} announcements`,
    localized: { key: '%@ posted %@ announcements', args: [author, String(bodies.length)] },
    data: { type: 'note', groupId },
  };
}

/**
 * Tells the rest of each group about new events and notes: one notification per
 * group per push, however many rows it carried, and announcements no more than
 * once a minute. The whole push is handled with a fixed number of queries, so a
 * device catching up after a week offline cannot fan out.
 */
export async function notifyNewShared(
  db: Database,
  env: PushEnv,
  authorId: string,
  rows: NewSharedRows,
): Promise<void> {
  try {
    const all = [...rows.scheduleRules, ...rows.groupNotes];
    if (all.length === 0) return;

    const groupIds = unique(all.map((row) => row.groupId));
    const [groupRows, members, authors, nameOf, recent] = await Promise.all([
      db
        .select({ id: groups.id, name: groups.name })
        .from(groups)
        .where(and(inArray(groups.id, groupIds), isNull(groups.deletedAt))),
      db
        .select({ groupId: groupMembers.groupId, userId: groupMembers.userId })
        .from(groupMembers)
        .where(and(inArray(groupMembers.groupId, groupIds), isNull(groupMembers.deletedAt))),
      db.select().from(users).where(inArray(users.id, [authorId])),
      activityNames(db, authorId, rows.scheduleRules),
      recentNoteAuthors(db, rows.groupNotes),
    ]);

    const author = (authors[0] && fullNameOf(authors[0])) ?? 'Someone';
    const recipients = (groupId: string) =>
      members
        .filter((member) => member.groupId === groupId && member.userId !== authorId)
        .map((member) => member.userId);
    // Someone already told about another person's note this minute stays quiet.
    const heardLately = (groupId: string, userId: string) =>
      recent.some((note) => note.groupId === groupId && note.userId !== userId);

    for (const { id: groupId, name } of groupRows) {
      const rules = rows.scheduleRules.filter((rule) => rule.groupId === groupId);
      if (rules.length > 0) {
        const title = text(rules[0]!.title) ?? nameOf(rules[0]!) ?? 'an event';
        const to = recipients(groupId);
        if (to.length > 0) await notifyUsers(db, env, to, eventMessage(author, groupId, name, rules, title));
      }

      const bodies = rows.groupNotes
        .filter((note) => note.groupId === groupId)
        .map((note) => text(note.text))
        .filter((body): body is string => body !== null);
      if (bodies.length > 0) {
        const to = recipients(groupId).filter((userId) => !heardLately(groupId, userId));
        if (to.length > 0) await notifyUsers(db, env, to, noteMessage(author, groupId, name, bodies));
      }
    }
  } catch (error) {
    console.error('sync push notice failed', error);
  }
}
