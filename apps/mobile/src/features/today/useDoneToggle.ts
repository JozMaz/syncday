import type { MarkOutcome } from '@scheduler/core';
import { useCallback, useEffect, useState } from 'react';
import { clearMark, markOccurrence } from '@/db';

interface Target {
  ruleId: string;
  occurrenceDate: string;
}

/**
 * Ticking an event off answers under the finger: the new state shows at once,
 * the write lands locally in the background (sync carries it on later), and the
 * optimistic value steps aside as soon as the stored one catches up. A write
 * that fails puts the tick back.
 */
export function useDoneToggle(target: Target | null, stored: MarkOutcome | null) {
  const [pending, setPending] = useState<{ mark: MarkOutcome | null } | null>(null);
  const key = target ? `${target.ruleId}/${target.occurrenceDate}` : null;

  useEffect(() => {
    if (pending && pending.mark === stored) setPending(null);
  }, [pending, stored]);

  // A different occurrence starts from what is stored, not from the last one's tap.
  useEffect(() => setPending(null), [key]);

  const mark = pending ? pending.mark : stored;

  const toggle = useCallback(() => {
    if (!target) return;
    const next = mark === 'done' ? null : 'done';
    setPending({ mark: next });
    const write = next
      ? markOccurrence(target.ruleId, target.occurrenceDate, next)
      : clearMark(target.ruleId, target.occurrenceDate);
    write.catch(() => setPending(null));
  }, [target, mark]);

  return { mark, done: mark === 'done', toggle };
}
