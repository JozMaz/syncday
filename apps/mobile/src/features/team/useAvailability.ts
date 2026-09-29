import type { LocalDate } from '@scheduler/core';
import { useCallback, useEffect, useState } from 'react';
import { fetchAvailability, isLimitError, type MemberAvailability } from '@/sync';

export function useAvailability(groupId: string, date: LocalDate) {
  const [members, setMembers] = useState<MemberAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMembers((await fetchAvailability(groupId, date)).members);
    } catch (cause) {
      if (isLimitError(cause)) setLocked(true);
      else setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, [groupId, date]);

  useEffect(() => {
    void load();
  }, [load]);

  return { members, loading, locked, error, reload: load };
}
