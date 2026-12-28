import type { ReactNode } from 'react';
import { daysAgo, formatDate, formatExact, planLabel } from '@/lib/api/format';
import type { AdminUser } from '@/lib/api/types';
import { Avatar, hueOf } from '../Avatar';
import { Badge } from '../Badge';
import { CopyButton } from '../CopyButton';
import { LastSeen } from '../LastSeen';
import { CAPTION } from '../surface';

const planTone = (user: AdminUser) => (user.plan === 'free' ? 'neutral' : user.planSource === 'store' ? 'success' : 'accent');

function Fact({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-zinc-900/[0.06] backdrop-blur-md dark:bg-white/[0.04] dark:ring-white/[0.08]">
      <div className={CAPTION}>{label}</div>
      <div className="mt-1 text-sm font-semibold">{children}</div>
      {hint ? <div className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">{hint}</div> : null}
    </div>
  );
}

/** The person at a glance, washed in their own colour: who, which plan, and when they were last in the app. */
export function UserHero({ user, position }: { user: AdminUser; position?: string }) {
  const hue = hueOf(user.id);
  return (
    <header className="relative isolate overflow-hidden px-5 pt-5 pb-6 md:px-8 md:pt-7 md:pb-7">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-90 dark:opacity-100"
        style={{
          background: `radial-gradient(110% 130% at 0% 0%, hsl(${hue} 90% 62% / 0.30), transparent 58%), radial-gradient(80% 120% at 100% 0%, hsl(${(hue + 60) % 360} 85% 62% / 0.20), transparent 62%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(15_23_42/0.08)_1px,transparent_1px)] bg-size-[18px_18px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)] dark:bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)]"
      />
      <div className="mb-4 h-5 text-xs font-medium text-zinc-500 dark:text-zinc-400">{position}</div>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 items-center gap-4 md:gap-5">
          <Avatar id={user.id} name={user.name} email={user.email} size="xl" />
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold tracking-tight md:text-2xl">{user.name ?? 'Bez jména'}</h2>
            {user.email ? (
              <div className="flex min-w-0 items-center gap-1">
                <a
                  href={`mailto:${encodeURIComponent(user.email)}`}
                  className="truncate text-sm text-zinc-600 hover:text-accent dark:text-zinc-300 dark:hover:text-accent-dark"
                >
                  {user.email}
                </a>
                <CopyButton value={user.email} label="Kopírovat e-mail" />
              </div>
            ) : (
              <div className="text-sm text-zinc-400">Bez e-mailu</div>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <Badge label={planLabel(user)} tone={planTone(user)} />
              {user.countedInStats ? null : <Badge label="Tester" tone="warning" />}
              {user.role === 'admin' ? <Badge label="Admin" tone="violet" /> : null}
            </div>
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2.5 lg:w-[340px]">
          <Fact label="Naposledy v appce" hint={formatExact(user.lastSeenAt) || undefined}>
            <LastSeen at={user.lastSeenAt} />
          </Fact>
          <Fact label="Registrace" hint={daysAgo(user.createdAt)}>
            {formatDate(user.createdAt)}
          </Fact>
        </div>
      </div>
    </header>
  );
}
