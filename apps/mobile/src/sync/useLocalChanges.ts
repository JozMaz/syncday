import { getTableName } from 'drizzle-orm';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useRef } from 'react';
import { SYNC_TABLES } from './tables';

const SYNCED_TABLES = new Set<string>(Object.values(SYNC_TABLES).map((table) => getTableName(table)));

/**
 * Calls `onChange` after any write to a synced table settles for `delayMs`.
 * Pulls write to these tables too, so the callback has to tell a local edit
 * from an applied server row itself.
 */
export function useLocalChanges(onChange: () => void, delayMs: number) {
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = addDatabaseChangeListener(({ tableName }) => {
      if (!SYNCED_TABLES.has(tableName)) return;
      clearTimeout(timer);
      timer = setTimeout(() => latest.current(), delayMs);
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [delayMs]);
}
