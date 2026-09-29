import type { LocalDate } from '@scheduler/core';
import { and, gte, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created } from '../mutation';
import { focusSessions } from '../schema';

export interface FocusRecord {
  activityId: string | null;
  ruleId: string | null;
  date: LocalDate;
  startedAt: string;
  minutes: number;
}

export async function recordFocusSession(record: FocusRecord) {
  if (record.minutes <= 0) return;
  await db.insert(focusSessions).values(created(record));
}

export const focusSessionsSinceQuery = (since: LocalDate) =>
  db
    .select()
    .from(focusSessions)
    .where(and(isNull(focusSessions.deletedAt), gte(focusSessions.date, since)));
