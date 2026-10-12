import { createElement, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';

type Tag = 'div' | 'p' | 'article' | 'header' | 'figure' | 'li';

/**
 * Fades and rises into place the first time it scrolls into view. `step`
 * staggers siblings; RevealObserver does the watching for the whole page.
 */
export function Reveal({
  as = 'div',
  step = 0,
  style,
  children,
  ...rest
}: { as?: Tag; step?: number; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  return createElement(
    as,
    { 'data-reveal': '', style: { ...style, '--delay': `${step * 90}ms` } as CSSProperties, ...rest },
    children,
  );
}
