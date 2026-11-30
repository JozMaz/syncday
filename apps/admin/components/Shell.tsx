'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { signOut } from '@/lib/api/client';
import { Button } from './Button';

const LINKS = [
  { href: '/', label: 'Přehled' },
  { href: '/users', label: 'Uživatelé' },
  { href: '/codes', label: 'Kódy a Pro zdarma' },
  { href: '/feedback', label: 'Zpětná vazba' },
  { href: '/notifications', label: 'Ranní připomínka' },
  { href: '/reminders', label: 'Připomínky událostí' },
];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <nav className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-zinc-200 bg-white px-4 py-2.5 md:w-56 md:flex-col md:items-stretch md:border-r md:border-b-0 md:px-3.5 md:py-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="pr-3 text-[17px] font-bold md:px-2.5 md:pb-4">Syncday Admin</div>
        {LINKS.map(({ href, label }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`rounded-xl px-2.5 py-2 text-sm font-medium whitespace-nowrap ${
                active
                  ? 'bg-blue-50 text-accent dark:bg-blue-950 dark:text-accent-dark'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              {label}
            </Link>
          );
        })}
        <div className="ml-auto md:mt-auto md:ml-0">
          <Button onClick={signOut}>Odhlásit</Button>
        </div>
      </nav>
      <main className="min-w-0 flex-1 px-4 pt-5 pb-12 md:px-8 md:pt-7">{children}</main>
    </div>
  );
}
