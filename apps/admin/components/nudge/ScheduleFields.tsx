import { Input } from '@/components/Input';
import { minuteToTime, timeToMinute } from '@/lib/api/format';
import type { EmptyDayNudge } from '@/lib/api/types';
import { WeekdayPicker } from './WeekdayPicker';

type Schedule = Pick<EmptyDayNudge, 'enabled' | 'minute' | 'weekdays'>;

export function ScheduleFields({ value, onChange }: { value: Schedule; onChange: (change: Partial<Schedule>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(event) => onChange({ enabled: event.target.checked })}
          className="size-4 accent-[var(--color-accent)]"
        />
        Posílat ranní připomínku
      </label>
      <div className={`flex flex-col gap-4 ${value.enabled ? '' : 'pointer-events-none opacity-50'}`}>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-zinc-500">Čas (místní čas každého uživatele)</span>
          <Input
            type="time"
            value={minuteToTime(value.minute)}
            onChange={(event) => {
              const minute = timeToMinute(event.target.value);
              if (minute !== null) onChange({ minute });
            }}
            className="w-32"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-zinc-500">Dny</span>
          <WeekdayPicker value={value.weekdays} onChange={(weekdays) => onChange({ weekdays })} />
          {value.weekdays === 0 ? <span className="text-xs text-red-600">Vyberte aspoň jeden den.</span> : null}
        </div>
      </div>
    </div>
  );
}
