import type { Id, SyncMeta } from '../domain';
import type { LocalDate } from '../time';

export const RSVP_ANSWERS = ['going', 'maybe', 'no'] as const;

export type RsvpAnswer = (typeof RSVP_ANSWERS)[number];

/** One member's answer to one occurrence of a group event. */
export interface EventResponse extends SyncMeta {
  id: Id;
  ruleId: Id;
  occurrenceDate: LocalDate;
  answer: RsvpAnswer;
  groupId: Id | null;
  authorId: Id | null;
}

export type RsvpSummary = Record<RsvpAnswer, Id[]>;

/** Latest answer per person wins, so changing your mind replaces the old one. */
export function summarizeRsvp(
  responses: readonly EventResponse[],
  ruleId: Id,
  date: LocalDate,
  viewerId: Id | null,
): { summary: RsvpSummary; mine: RsvpAnswer | null } {
  const latest = new Map<Id, EventResponse>();
  for (const response of responses) {
    if (response.deletedAt || response.ruleId !== ruleId || response.occurrenceDate !== date) continue;
    const who = response.authorId ?? viewerId;
    if (!who) continue;
    const current = latest.get(who);
    if (!current || response.updatedAt > current.updatedAt) latest.set(who, response);
  }

  const summary: RsvpSummary = { going: [], maybe: [], no: [] };
  for (const [who, response] of latest) summary[response.answer].push(who);
  return { summary, mine: viewerId ? (latest.get(viewerId)?.answer ?? null) : null };
}

/** A short message pinned to a group, e.g. "No practice on Thursday". */
export interface GroupNote extends SyncMeta {
  id: Id;
  groupId: Id | null;
  authorId: Id | null;
  text: string;
}
