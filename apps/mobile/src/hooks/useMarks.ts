import { indexMarks, type MarkIndex } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { activeMarksQuery, toMark } from '@/db';

export function useMarks(): MarkIndex {
  const { data } = useLiveQuery(activeMarksQuery);
  return useMemo(() => indexMarks((data ?? []).map(toMark)), [data]);
}
