import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { day } from '@/lib/content';
import { WidgetCard, type WidgetSize } from './WidgetCard';

/** The Habits widget: two goals when small, with amounts and streaks when bigger. */
export function HabitsWidget({ size = 'small', className }: { size?: WidgetSize; className?: string }) {
  const detailed = size !== 'small';
  return (
    <WidgetCard size={size} className={className}>
      <div className="space-y-2.5">
        {day.habits.slice(0, 2).map((habit) => (
          <div key={habit.name}>
            <div className="mb-1 flex items-center gap-[5px] text-xs font-semibold">
              <Icon name={habit.icon} className="size-3" style={{ color: habit.tint }} />
              {habit.name}
              {detailed && <span className="ml-auto text-[11px] text-[#ff9500]">{habit.streak} day streak</span>}
            </div>
            <ProgressBar value={habit.progress} tint={habit.tint} />
            {detailed && <small className="mt-[3px] block text-[11px] text-ink-3">{habit.amount}</small>}
          </div>
        ))}
      </div>
    </WidgetCard>
  );
}
