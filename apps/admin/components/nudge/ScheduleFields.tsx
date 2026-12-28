import type { EmptyDayNudge } from '@/lib/api/types';
import { Switch } from '../Switch';
import { CAPTION } from '../surface';
import { TimeSelect } from './TimeSelect';
import { WeekdayPicker } from './WeekdayPicker';

type Schedule = Pick<EmptyDayNudge, 'enabled' | 'minute' | 'weekdays'>;

export function ScheduleFields({ value, onChange }: { value: Schedule; onChange: (change: Partial<Schedule>) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200/70 bg-white/60 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
        <div className="text-sm">
          <div className="font-medium">Posílat ranní připomínku</div>
          <div className="text-zinc-500">{value.enabled ? 'Zapnuto' : 'Vypnuto, nikomu nic nepřijde.'}</div>
        </div>
        <Switch label="Posílat ranní připomínku" checked={value.enabled} onChange={(enabled) => onChange({ enabled })} />
      </div>
      <div className={`flex flex-wrap gap-x-8 gap-y-5 transition-opacity ${value.enabled ? '' : 'pointer-events-none opacity-40'}`}>
        <div className="flex flex-col gap-2">
          <span className={CAPTION}>Čas (místní čas každého uživatele)</span>
          <TimeSelect label="Čas připomínky" value={value.minute} onChange={(minute) => onChange({ minute })} />
        </div>
        <div className="flex flex-col gap-2">
          <span className={CAPTION}>Dny</span>
          <WeekdayPicker value={value.weekdays} onChange={(weekdays) => onChange({ weekdays })} />
          {value.weekdays === 0 ? <span className="text-xs text-rose-600">Vyberte aspoň jeden den.</span> : null}
        </div>
      </div>
    </div>
  );
}
