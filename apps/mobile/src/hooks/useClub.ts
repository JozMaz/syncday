import { summarizeRsvp, type EventResponse, type GroupNote, type LocalDate } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useCallback, useMemo } from 'react';
import { activeNotesQuery, activeResponsesQuery, toNote, toResponse } from '@/db';
import { useViewerId } from '@/sync';

export function useResponses(): EventResponse[] {
  const { data } = useLiveQuery(activeResponsesQuery);
  return useMemo(() => (data ?? []).map(toResponse), [data]);
}

/** Answers for any occurrence, from one live query for the whole day view. */
export function useRsvpLookup() {
  const responses = useResponses();
  const viewerId = useViewerId();
  return useCallback(
    (ruleId: string, date: LocalDate) => summarizeRsvp(responses, ruleId, date, viewerId),
    [responses, viewerId],
  );
}

export function useGroupNotes(): GroupNote[] {
  const { data } = useLiveQuery(activeNotesQuery);
  return useMemo(() => (data ?? []).map(toNote), [data]);
}
