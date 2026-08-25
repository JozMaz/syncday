import {
  toChecklistDraft,
  type ChecklistDraft,
  type DetailScope,
  type Frequency,
  type LocalDate,
} from '@scheduler/core';
import { useCallback, useEffect, useState } from 'react';
import {
  getOverrideNotes,
  getRule,
  listChecklistForScope,
  modifyOccurrence,
  saveChecklistDrafts,
  updateRule,
} from '@/db';

export interface DetailsLayer {
  notes: string;
  checklist: ChecklistDraft[];
}

const EMPTY: DetailsLayer = { notes: '', checklist: [] };

export interface EventDetailsState {
  scope: DetailScope;
  series: DetailsLayer;
  day: DetailsLayer;
}

const INITIAL: EventDetailsState = { scope: 'series', series: EMPTY, day: EMPTY };

/**
 * Both layers are held at once so flipping the scope switch reveals the other
 * one rather than overwriting what is already there. Only what actually changed
 * is written back, so an untouched layer never creates an override.
 */
export function useEventDetails(ruleId: string | undefined, date: LocalDate | undefined) {
  const [state, setState] = useState<EventDetailsState>(INITIAL);
  const [loaded, setLoaded] = useState<EventDetailsState>(INITIAL);

  useEffect(() => {
    if (!ruleId) return;

    void (async () => {
      const [rule, seriesItems, dayNotes, dayItems] = await Promise.all([
        getRule(ruleId),
        listChecklistForScope(ruleId, null),
        date ? getOverrideNotes(ruleId, date) : Promise.resolve(null),
        date ? listChecklistForScope(ruleId, date) : Promise.resolve([]),
      ]);

      const next: EventDetailsState = {
        scope: rule?.detailScope ?? 'series',
        series: {
          notes: rule?.notes ?? '',
          checklist: seriesItems.map(toChecklistDraft),
        },
        day: { notes: dayNotes ?? '', checklist: dayItems.map(toChecklistDraft) },
      };
      setState(next);
      setLoaded(next);
    })();
  }, [ruleId, date]);

  const patchLayer = useCallback(
    (scope: DetailScope, changes: Partial<DetailsLayer>) =>
      setState((current) => ({
        ...current,
        [scope]: { ...current[scope], ...changes },
      })),
    [],
  );

  const setScope = useCallback(
    (scope: DetailScope) => setState((current) => ({ ...current, scope })),
    [],
  );

  const save = useCallback(
    async (id: string, freq: Frequency, occurrenceDate: LocalDate) => {
      // A one-off is always edited on the series layer, so the stored scope
      // follows what the form actually showed.
      await updateRule(id, {
        detailScope: freq === 'none' ? 'series' : state.scope,
        notes: state.series.notes.trim() || null,
      });
      await saveChecklistDrafts(id, null, state.series.checklist);

      if (freq === 'none') return;

      const notes = state.day.notes.trim() || null;
      if (notes !== (loaded.day.notes.trim() || null)) {
        await modifyOccurrence(id, occurrenceDate, { notes });
      }
      await saveChecklistDrafts(id, occurrenceDate, state.day.checklist);
    },
    [state, loaded],
  );

  return { state, setScope, patchLayer, save };
}
