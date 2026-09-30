import { WATER_PRESET, type HabitAudience, type HabitDraft } from '@scheduler/core';
import { useEffect, useState } from 'react';
import { createHabit, deleteHabit, updateHabit } from '@/db';
import { useHabits } from '@/hooks';
import { syncNotifications } from '@/notifications';

function toDraft(habit: HabitDraft): HabitDraft {
  const { name, symbol, color, kind, unit, target, step, byWeekday } = habit;
  const { remindEveryMin, windowFrom, windowTo } = habit;
  return { name, symbol, color, kind, unit, target, step, byWeekday, remindEveryMin, windowFrom, windowTo };
}

export function useHabitForm(id: string | undefined) {
  const habits = useHabits();
  const existing = id ? habits.find((habit) => habit.id === id) : undefined;
  const [draft, setDraft] = useState<HabitDraft>(WATER_PRESET);
  const [audience, setAudience] = useState<HabitAudience>({ groupId: null, assigneeId: null });

  useEffect(() => {
    if (!existing) return;
    setDraft(toDraft(existing));
    setAudience({ groupId: existing.groupId, assigneeId: existing.assigneeId });
  }, [existing?.id]);

  const patch = (changes: Partial<HabitDraft>) => setDraft((current) => ({ ...current, ...changes }));

  const save = async () => {
    const clean = { ...draft, name: draft.name.trim() };
    if (existing) await updateHabit(existing.id, { ...clean, ...audience });
    else await createHabit(clean, audience, habits.length);
    // Turning reminders on is the moment to ask, not app launch.
    await syncNotifications({ requestPermission: clean.remindEveryMin !== null });
  };

  const remove = async () => {
    if (existing) await deleteHabit(existing.id);
  };

  const canSave = draft.name.trim().length > 0 && draft.target > 0 && draft.step > 0;

  return { draft, patch, audience, setAudience, save, remove, canSave, isNew: !existing };
}
