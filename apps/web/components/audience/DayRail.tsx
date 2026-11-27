import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const rail = 'absolute left-[3px] lg:left-[135px]';
const now = 'sticky top-[62svh]';

/**
 * The line a calendar draws for now, running down the story as it's read. The
 * dashed rail is the time ahead; the solid line and its dot are how far you've
 * got. Script always trails a phone's scrolling and shakes, so the browser does
 * all of it: the solid line sits still in the page, and a cover holds the dot's
 * place and hides the line from there down. The cover's box runs a screen past
 * the rail, which stops it level with the rail's end.
 */
export function DayRail({ accent, children }: { accent: string; children: ReactNode }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className={cn(rail, 'inset-y-0 w-[2px] -translate-x-[0.5px] rounded-full')}
        style={{ background: accent }}
      />
      <div aria-hidden="true" className={cn(rail, 'top-0 -bottom-[100vh]')}>
        <div className={cn(now, 'h-screen w-1 -translate-x-[1.5px] bg-paper-2')} />
      </div>
      <div aria-hidden="true" className={cn(rail, 'inset-y-0 border-l border-dashed border-ink/15')} />
      <div aria-hidden="true" className={cn(rail, 'inset-y-0 z-[1]')}>
        <div className={now}>
          <span
            className="absolute size-[11px] -translate-x-[4.5px] -translate-y-1/2 rounded-full ring-4 ring-paper-2"
            style={{ background: accent }}
          />
        </div>
      </div>
      {children}
    </div>
  );
}
