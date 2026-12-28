import type { ReactNode } from 'react';
import { ACCOUNT_LABEL, formatDate, SIGN_IN_LABEL } from '@/lib/api/format';
import type { UserDetail } from '@/lib/api/types';
import { CopyButton } from '../CopyButton';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 py-1.5 text-sm">
      <dt className="shrink-0 text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="flex min-w-0 items-center justify-end gap-1 text-right font-medium">{children}</dd>
    </div>
  );
}

const accountName = (type: string | null) =>
  type ? (ACCOUNT_LABEL[type as keyof typeof ACCOUNT_LABEL] ?? type) : 'Nevybráno';

/** How they signed up and what they told the app about themselves. */
export function AccountFacts({ user }: { user: UserDetail }) {
  return (
    <dl className="divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
      <Row label="Přihlášení">{SIGN_IN_LABEL[user.signInMethod]}</Row>
      <Row label="Typ účtu">{accountName(user.accountType)}</Row>
      {user.planExpiresAt ? <Row label="Pro do">{formatDate(user.planExpiresAt)}</Row> : null}
      <Row label="ID">
        <span className="truncate font-mono text-xs text-zinc-600 dark:text-zinc-300" title={user.id}>
          {user.id}
        </span>
        <CopyButton value={user.id} label="Kopírovat ID" />
      </Row>
    </dl>
  );
}
