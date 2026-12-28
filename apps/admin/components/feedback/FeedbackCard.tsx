import Link from 'next/link';
import { FEEDBACK_KIND_LABEL, feedbackContext, formatDateTime } from '@/lib/api/format';
import { useFeedbackStatus } from '@/lib/api/queries';
import { userHref } from '@/lib/userHref';
import type { FeedbackItem, FeedbackKind } from '@/lib/api/types';
import { Avatar } from '../Avatar';
import { Badge, type Tone } from '../Badge';
import { Button } from '../Button';
import { Icon, type IconName } from '../icons';
import { SURFACE } from '../surface';

const KIND: Record<FeedbackKind, { icon: IconName; tone: Tone; ring: string }> = {
  idea: { icon: 'idea', tone: 'violet', ring: 'from-violet-500/70' },
  problem: { icon: 'alert', tone: 'danger', ring: 'from-rose-500/70' },
  other: { icon: 'message', tone: 'neutral', ring: 'from-zinc-400/60' },
};

/** One message as it was written; plain text only, whatever it contains. */
export function FeedbackCard({ item }: { item: FeedbackItem }) {
  const status = useFeedbackStatus();
  const next = item.status === 'new' ? 'done' : 'new';
  const kind = KIND[item.kind];
  const reply = item.email ? `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent('Syncday')}` : null;

  return (
    <article className={`${SURFACE} relative overflow-hidden p-5`}>
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 bg-linear-to-b ${kind.ring} to-transparent`} />
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {item.userId ? (
          <Link href={userHref(item.userId)} className="group inline-flex items-center gap-2.5" title="Otevřít detail uživatele">
            <Avatar id={item.userId} name={item.name} email={item.email} size="sm" />
            <span className="font-semibold group-hover:text-accent dark:group-hover:text-accent-dark">{item.name ?? item.email ?? 'Bez jména'}</span>
          </Link>
        ) : (
          <span className="font-semibold text-zinc-500">Smazaný účet</span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Icon name={kind.icon} className="size-3.5 text-zinc-400" />
          <Badge label={FEEDBACK_KIND_LABEL[item.kind]} tone={kind.tone} />
        </span>
        <time className="ml-auto text-xs text-zinc-400" dateTime={item.createdAt}>
          {formatDateTime(item.createdAt)}
        </time>
      </header>
      <p className="mt-3 text-[15px] leading-relaxed break-words whitespace-pre-wrap">{item.message}</p>
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-wrap gap-1.5">
          {feedbackContext(item.context).map((part) => (
            <span key={part} className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-500 dark:bg-white/[0.05] dark:text-zinc-400">
              {part}
            </span>
          ))}
        </span>
        <span className="flex gap-2">
          {reply ? (
            <a
              href={reply}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-accent transition hover:bg-accent/10 dark:text-accent-dark"
            >
              <Icon name="mail" className="size-3.5" />
              Odpovědět
            </a>
          ) : null}
          <Button size="sm" disabled={status.isPending} onClick={() => status.mutate({ id: item.id, status: next })}>
            {item.status === 'new' ? (
              <>
                <Icon name="check" className="size-3.5" />
                Vyřízeno
              </>
            ) : (
              'Vrátit mezi nové'
            )}
          </Button>
        </span>
      </footer>
    </article>
  );
}
