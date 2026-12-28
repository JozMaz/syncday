'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { signOut } from '@/lib/api/client';
import { useFeedback } from '@/lib/api/queries';
import { Backdrop } from './Backdrop';
import { Icon, type IconName } from './icons';

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Přehled', icon: 'overview' },
  { href: '/users', label: 'Uživatelé', icon: 'users' },
  { href: '/codes', label: 'Kódy a Pro zdarma', icon: 'ticket' },
  { href: '/feedback', label: 'Zpětná vazba', icon: 'message' },
  { href: '/notifications', label: 'Ranní připomínka', icon: 'sun' },
  { href: '/reminders', label: 'Připomínky událostí', icon: 'bell' },
];

/** When the page bounces past its ends, the sidebar's glass carries on and fades out instead of stopping at a hard edge. */
const BLEED = [
  'md:before:pointer-events-none md:before:absolute md:before:inset-x-0 md:before:bottom-full md:before:h-56 md:before:border-r md:before:border-inherit md:before:bg-inherit md:before:backdrop-blur-2xl md:before:[mask-image:linear-gradient(to_top,black,transparent)]',
  'md:after:pointer-events-none md:after:absolute md:after:inset-x-0 md:after:top-full md:after:h-56 md:after:border-r md:after:border-inherit md:after:bg-inherit md:after:backdrop-blur-2xl md:after:[mask-image:linear-gradient(to_bottom,black,transparent)]',
].join(' ');

function Brand() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5 pr-3 md:px-2 md:pb-2">
      <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-[#4a7dff] to-violet-500 text-[15px] font-bold text-white shadow-[0_6px_20px_-6px_rgb(47_107_255/0.7),inset_0_1px_0_rgb(255_255_255/0.3)]">
        S
      </span>
      <span className="hidden leading-tight sm:block">
        <span className="block text-[15px] font-semibold tracking-tight">Syncday</span>
        <span className="hidden text-[11px] font-medium text-zinc-400 md:block">Admin</span>
      </span>
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const fresh = useFeedback('new').data?.counts.new ?? 0;

  return (
    <div className="relative isolate flex min-h-screen flex-col md:flex-row">
      <Backdrop />
      <aside className={`sticky top-0 z-30 flex ${BLEED} shrink-0 items-center gap-1 overflow-x-auto border-b border-zinc-200/70 bg-white/70 px-3 py-2.5 backdrop-blur-2xl md:h-screen md:w-64 md:flex-col md:items-stretch md:gap-0 md:overflow-visible md:border-r md:border-b-0 md:bg-white/50 md:px-4 md:py-6 dark:border-white/[0.06] dark:bg-zinc-950/60 md:dark:bg-zinc-950/40`}>
        <Brand />
        <nav className="flex gap-1 md:mt-6 md:flex-col">
          {LINKS.map(({ href, label, icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            const count = href === '/feedback' ? fresh : 0;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm sm:gap-3 sm:px-3 font-medium whitespace-nowrap transition ${
                  active
                    ? 'bg-white text-zinc-900 shadow-[0_1px_3px_rgb(0_0_0/0.08)] dark:bg-white/[0.08] dark:text-white dark:shadow-none'
                    : 'text-zinc-500 hover:bg-zinc-900/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-white'
                }`}
              >
                {active ? (
                  <span className="absolute top-1/2 -left-4 hidden h-5 w-1 -translate-y-1/2 rounded-r-full bg-linear-to-b from-accent to-violet-500 md:block" />
                ) : null}
                <Icon
                  name={icon}
                  className={`size-[18px] transition ${active ? 'text-accent dark:text-accent-dark' : 'group-hover:scale-110'}`}
                />
                <span className="hidden sm:inline">{label}</span>
                {count > 0 ? (
                  <span className="ml-auto rounded-full bg-accent px-1.5 py-px font-mono text-[10px] font-semibold text-white">
                    {count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={signOut}
          className="ml-auto flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-zinc-500 transition hover:bg-rose-500/[0.06] hover:text-rose-600 md:mt-auto md:ml-0 dark:text-zinc-400 dark:hover:text-rose-300"
        >
          <Icon name="logout" className="size-[18px]" />
          <span className="hidden sm:inline">Odhlásit</span>
        </button>
      </aside>
      <main key={pathname} className="min-w-0 flex-1 animate-rise px-4 pt-7 pb-16 md:px-10 md:pt-10">
        <div className="mx-auto max-w-[1280px]">{children}</div>
      </main>
    </div>
  );
}
