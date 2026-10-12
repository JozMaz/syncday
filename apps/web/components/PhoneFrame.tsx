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
      <img src={src} alt={alt} width={780} height={1695} loading={lazy ? 'lazy' : 'eager'} className="size-full" />
    </PhoneFrame>
  );
}
