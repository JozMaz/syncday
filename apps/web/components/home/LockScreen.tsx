import { Icon } from '@/components/Icon';
import { PhoneFrame } from '@/components/PhoneFrame';
import { day } from '@/lib/content';
import { LiveActivity } from './LiveActivity';

/** A Lock Screen as Syncday leaves it: the next plan above the clock, focus below. */
export function LockScreen() {
  return (
    <PhoneFrame
      label="A Lock Screen with a Syncday widget and a focus session counting down"
      className="[--w:300px] shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.14),0_50px_120px_-30px_rgb(84_92_255/0.35)] sm:[--w:340px]"
      screenClassName="flex flex-col items-center px-[7%] pt-[18%] pb-[6%] text-white bg-[radial-gradient(90%_55%_at_30%_10%,rgb(120_132_255/0.55),transparent_60%),radial-gradient(80%_60%_at_90%_70%,rgb(255_128_170/0.35),transparent_60%),linear-gradient(180deg,#1b2050_0%,#10122a_55%,#07070d_100%)]"
    >
      <p className="text-[calc(var(--w)*0.044)] font-semibold opacity-85">Monday 12 October</p>
      <p className="-mt-1 text-[calc(var(--w)*0.27)] leading-none font-semibold tracking-[-0.02em] tabular-nums">9:41</p>
      <div className="mt-3.5 self-stretch rounded-[18px] bg-white/15 px-3.5 py-2.5 backdrop-blur-md">
        <small className="block text-[10px] font-bold tracking-wider opacity-80">NEXT</small>
        <strong className="flex items-center gap-1.5 text-base">
          <Icon name={day.next.icon} className="size-4" />
          {day.next.title}
        </strong>
        <span className="text-xs opacity-80 tabular-nums">{day.next.range}</span>
      </div>
      <LiveActivity />
      <div className="mt-4 flex justify-between self-stretch px-[4%]" aria-hidden="true">
        {(['torch', 'camera'] as const).map((name) => (
          <span key={name} className="grid size-[46px] place-items-center rounded-full bg-white/15 backdrop-blur-md">
            <Icon name={name} className="size-5" />
          </span>
        ))}
      </div>
    </PhoneFrame>
  );
}
