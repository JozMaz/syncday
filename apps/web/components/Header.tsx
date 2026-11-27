'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { Brand } from './Brand';
import { site } from '@/lib/site';
import { Container } from './Container';
import { ScrollLink } from './ScrollLink';

const links = [
  { href: '/#day', label: 'Features' },
  { href: '/#together', label: 'Groups' },
  { href: '/#for', label: "Who it's for" },
  { href: '/#widgets', label: 'Widgets' },
  { href: '/#pricing', label: 'Pricing' },
];

/** Clear over the top of the page, frosted once the page moves under it. */
export function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-[background-color,box-shadow] duration-300',
        scrolled && 'bg-paper/80 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl backdrop-saturate-200',
      )}
    >
      <Container className="flex h-16 items-center gap-8">
        <Brand />
        <nav aria-label="Main" className="ml-auto hidden gap-7 lg:flex">
          {links.map((link) => (
            <ScrollLink key={link.href} href={link.href} className="text-[15px] text-ink-2 transition-colors hover:text-ink">
              {link.label}
            </ScrollLink>
          ))}
        </nav>
        <a
          href={site.appStore.url}
          className="ml-auto inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#23252e] lg:ml-0"
        >
          <span className="size-[7px] rounded-full bg-[#34c759] shadow-[0_0_0_3px_rgb(52_199_89/0.25)]" />
          Get it on iPhone
        </a>
      </Container>
    </header>
  );
}
