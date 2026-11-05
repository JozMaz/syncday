import { LockScreenFrame, NextWidget } from '@/components/LockScreenFrame';
import { day } from '@/lib/content';
import { LiveActivity } from './LiveActivity';

/** A Lock Screen as Syncday leaves it: the next plan above the clock, focus below. */
export function LockScreen() {
  return (
    <LockScreenFrame
      date="Monday 12 October"
      time="9:41"
      label="A Lock Screen with a Syncday widget and a focus session counting down"
      className="[--w:300px] shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.14),0_50px_120px_-30px_rgb(84_92_255/0.35)] sm:[--w:340px]"
    >
      <NextWidget icon={day.next.icon} title={day.next.title} range={day.next.range} />
      <LiveActivity />
    </LockScreenFrame>
  );
}
