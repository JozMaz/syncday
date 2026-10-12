import { Brand } from './Brand';
import { Container } from './Container';
import { Operator } from './Operator';
import { SupportEmail } from './SupportEmail';
import { site } from '@/lib/site';

const links = [
  { href: '/support', label: 'Support' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
];

export function Footer() {
  return (
    <footer className="border-t border-line py-14 text-sm text-ink-3">
      <Container className="grid gap-x-10 gap-y-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <Brand />
          <p className="mt-2.5 max-w-[34ch]">A day planner for iPhone, for you and the people in your day.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-6 gap-y-2.5 md:justify-end">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="text-ink-2 hover:text-ink">
              {link.label}
            </a>
          ))}
          <SupportEmail className="text-ink-2 hover:text-ink" />
        </nav>
        <p className="text-[13px] leading-relaxed md:col-span-2">
          <Operator />.
          <br />© 2026 {site.operator.name}. Apple, iPhone, App Store and Dynamic Island are trademarks of Apple Inc.
        </p>
      </Container>
    </footer>
  );
}
