import { Icon } from '@/components/Icon';
import { WidgetCard } from '@/components/widgets/WidgetCard';

export interface AnnouncementData {
  text: string;
  from: string;
  group: string;
}

/** The banner an announcement leaves at the top of Today until it has been read. */
export function AnnouncementMock({ text, from, group }: AnnouncementData) {
  return (
    <WidgetCard>
      <div className="flex items-start gap-3">
        <Icon name="megaphone" className="mt-0.5 size-[22px] shrink-0 text-brand" />
        <div>
          <p className="text-[15px] leading-snug font-medium">{text}</p>
          <p className="mt-1 text-xs text-ink-3">
            From {from} · {group}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
