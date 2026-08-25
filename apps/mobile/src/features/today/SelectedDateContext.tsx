import { addDays, todayIn, type LocalDate } from '@scheduler/core';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useSettings } from '@/hooks';

interface SelectedDateValue {
  date: LocalDate;
  today: LocalDate;
  isToday: boolean;
  setDate: (date: LocalDate) => void;
  shift: (days: number) => void;
  goToToday: () => void;
}

const SelectedDateContext = createContext<SelectedDateValue | null>(null);

export function SelectedDateProvider({ children }: { children: ReactNode }) {
  const { timeZone } = useSettings();
  const today = todayIn(timeZone);
  const [date, setDate] = useState<LocalDate>(today);

  const value = useMemo<SelectedDateValue>(
    () => ({
      date,
      today,
      isToday: date === today,
      setDate,
      shift: (days) => setDate((current) => addDays(current, days)),
      goToToday: () => setDate(today),
    }),
    [date, today],
  );

  return <SelectedDateContext.Provider value={value}>{children}</SelectedDateContext.Provider>;
}

export function useSelectedDate(): SelectedDateValue {
  const context = useContext(SelectedDateContext);
  if (!context) throw new Error('useSelectedDate must be used inside <SelectedDateProvider>');
  return context;
}
