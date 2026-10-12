import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * An iPhone around a screen. Size it with a `[--w:…]` class, per breakpoint
 * if need be; everything inside scales from that one width.
 */
export function PhoneFrame({
  className,
  screenClassName,
  label,
  children,
}: {
  className?: string;
  screenClassName?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <figure className={cn('phone m-0 shrink-0', className)} aria-label={label}>
      <span className="phone-button top-[17%] -left-[0.9%] h-[4.5%]" aria-hidden="true" />
      <span className="phone-button top-[24.5%] -left-[0.9%] h-[8%]" aria-hidden="true" />
      <span className="phone-button top-[34%] -left-[0.9%] h-[8%]" aria-hidden="true" />
      <span className="phone-button top-[27%] -right-[0.9%] h-[12%]" aria-hidden="true" />
      <div className={cn('phone-screen', screenClassName)}>{children}</div>
    </figure>
  );
}

/** A screenshot of the app in a phone. */
export function PhoneShot({
  src,
  alt = '',
  className,
  lazy = true,
}: {
  src: string;
  alt?: string;
  className?: string;
  lazy?: boolean;
}) {
  return (
    <PhoneFrame className={className}>
      <img
        src={src}
        alt={alt}
        width={780}
        height={1695}
        loading={lazy ? 'lazy' : 'eager'}
        fetchPriority={lazy ? 'auto' : 'high'}
        decoding="async"
        className="size-full"
      />
    </PhoneFrame>
  );
}
