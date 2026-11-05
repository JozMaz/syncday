import { Icon, type IconName } from '@/components/Icon';
import { WidgetCaption, WidgetCard } from '@/components/widgets/WidgetCard';
import { Face } from './Face';

export interface PlansData {
  caption: string;
  plans: { title: string; range: string; icon: IconName; tint: string; person?: string; tag?: string }[];
}

/** A group's plans in a list, each with who it's for or how it repeats. */
export function PlansMock({ caption, plans }: PlansData) {
  return (
    <WidgetCard>
      <WidgetCaption>{caption}</WidgetCaption>
      <ul className="mt-2 divide-y divide-line">
        {plans.map((plan) => (
          <li key={plan.title} className="flex items-center gap-2.5 py-2 first:pt-1 last:pb-0.5">
            <span
              className="grid size-[34px] shrink-0 place-items-center rounded-[10px]"
              style={{ background: `${plan.tint}26`, color: plan.tint }}
            >
              <Icon name={plan.icon} className="size-[17px]" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm leading-tight font-semibold">{plan.title}</div>
              <div className="mt-0.5 flex items-center gap-1 text-xs text-ink-3">
                <span className="tabular-nums">{plan.range}</span>
                {plan.tag && <span className="truncate">· {plan.tag}</span>}
              </div>
            </div>
            {plan.person && (
              <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-ink-2">
                For {plan.person}
                <Face name={plan.person} className="size-[22px] text-[9px]" />
              </span>
            )}
          </li>
        ))}
      </ul>
    </WidgetCard>
  );
}
