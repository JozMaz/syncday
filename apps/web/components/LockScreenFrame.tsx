import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { PhoneFrame } from './PhoneFrame';

const dusk =
  'radial-gradient(90% 55% at 30% 10%, rgb(120 132 255 / 0.55), transparent 60%), radial-gradient(80% 60% at 90% 70%, rgb(255 128 170 / 0.35), transparent 60%), linear-gradient(180deg, #1b2050 0%, #10122a 55%, #07070d 100%)';

/** A phone showing its Lock Screen: wallpaper, date and clock, then what sits on it. */
export function LockScreenFrame({
  date,
  time,
  label,
  wallpaper = dusk,
  className,
  children,
}: {
  date: string;
  time: string;
  label: string;
  wallpaper?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <PhoneFrame label={label} className={className} screenClassName="flex flex-col items-center px-[7%] pt-[18%] pb-[6%] text-white">
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: wallpaper }} />
      <p className="text-[calc(var(--w)*0.044)] font-semibold opacity-85">{date}</p>
      <p className="-mt-1 text-[calc(var(--w)*0.27)] leading-none font-semibold tracking-[-0.02em] tabular-nums">{time}</p>
      {children}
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

/** The Lock Screen widget for what comes next. */
export function NextWidget({ icon, title, range }: { icon: IconName; title: string; range: string }) {
  return (
    <div className="mt-3.5 self-stretch rounded-[18px] bg-white/15 px-3.5 py-2.5 backdrop-blur-md">
      <small className="block text-[10px] font-bold tracking-wider opacity-80">NEXT</small>
      <strong className="flex items-center gap-1.5 text-base">
        <Icon name={icon} className="size-4" />
        {title}
      </strong>
      <span className="text-xs opacity-80 tabular-nums">{range}</span>
    </div>
  );
}
