'use client';

import { useLenis } from 'lenis/react';
import type { AnchorHTMLAttributes, MouseEvent } from 'react';

/**
 * A link to a section. On the page that has the section it glides there,
 * landing the section's top under the header; anywhere else it navigates.
 */
export function ScrollLink({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const lenis = useLenis();

  const glide = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const hash = href.slice(href.indexOf('#'));
    const target = hash.length > 1 ? document.querySelector<HTMLElement>(hash) : null;
    if (!target || event.defaultPrevented) return;
    event.preventDefault();
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    if (lenis) {
      lenis.scrollTo(target, { offset: -margin, duration: 1.2 });
    } else {
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - margin, behavior: 'smooth' });
    }
    history.replaceState(null, '', hash);
  };

  return <a href={href} onClick={glide} {...rest} />;
}
