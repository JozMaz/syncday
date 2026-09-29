import type { EventResponse, GroupNote, RsvpAnswer } from '@scheduler/core';
import { and, desc, eq, isNull, or } from 'drizzle-orm';
import { db } from '../client';
import { created, touched } from '../mutation';
import { eventResponses, groupNotes, type EventResponseRow, type GroupNoteRow } from '../schema';

export const activeResponsesQuery = db
  .select()
  .from(eventResponses)
  .where(isNull(eventResponses.deletedAt));

export const activeNotesQuery = db
  .select()
  .from(groupNotes)
  .where(isNull(groupNotes.deletedAt))
  .orderBy(desc(groupNotes.createdAt));

export const toResponse = (row: EventResponseRow): EventResponse => ({
  id: row.id,
  ruleId: row.ruleId,
  occurrenceDate: row.occurrenceDate,
  answer: row.answer,
  groupId: row.groupId,
  authorId: row.authorId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  deletedAt: row.deletedAt,
});

export const toNote = (row: GroupNoteRow): GroupNote => ({
  id: row.id,
  groupId: row.groupId,
  authorId: row.authorId,
  text: row.text,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  deletedAt: row.deletedAt,
});

/** One answer per person per occurrence: changing it updates the row. */
export async function answerEvent(
  ruleId: string,
  occurrenceDate: string,
  groupId: string,
  answer: RsvpAnswer,
  viewerId: string | null,
) {
  const mine = and(
    eq(eventResponses.ruleId, ruleId),
    eq(eventResponses.occurrenceDate, occurrenceDate),
    viewerId
      ? or(isNull(eventResponses.authorId), eq(eventResponses.authorId, viewerId))
      : isNull(eventResponses.authorId),
  );
  const [existing] = await db.select({ id: eventResponses.id }).from(eventResponses).where(mine).limit(1);
  if (existing) {
    await db.update(eventResponses).set(touched({ answer })).where(eq(eventResponses.id, existing.id));
    return;
  }
  await db.insert(eventResponses).values(created({ ruleId, occurrenceDate, groupId, answer }));
}

export async function postNote(groupId: string, text: string) {
  await db.insert(groupNotes).values(created({ groupId, text }));
}
