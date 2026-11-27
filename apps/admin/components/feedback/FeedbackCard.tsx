import { FEEDBACK_KIND_LABEL, feedbackContext, formatDateTime } from '@/lib/api/format';
import { useFeedbackStatus } from '@/lib/api/queries';
import type { FeedbackItem } from '@/lib/api/types';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Card } from '../Card';

/** One message as it was written; plain text only, whatever it contains. */
export function FeedbackCard({ item }: { item: FeedbackItem }) {
  const status = useFeedbackStatus();
  const next = item.status === 'new' ? 'done' : 'new';
  const reply = item.email ? `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent('Syncday')}` : null;

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Badge label={FEEDBACK_KIND_LABEL[item.kind]} tone={item.kind === 'problem' ? 'accent' : 'neutral'} />
        <span className="font-semibold">{item.name ?? 'Smazaný účet'}</span>
        {reply ? (
          <a href={reply} className="text-accent hover:underline dark:text-accent-dark">
            {item.email}
          </a>
        ) : null}
        <span className="ml-auto text-xs text-zinc-400">{formatDateTime(item.createdAt)}</span>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed break-words whitespace-pre-wrap">{item.message}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-zinc-400">{feedbackContext(item.context)}</span>
        <Button disabled={status.isPending} onClick={() => status.mutate({ id: item.id, status: next })}>
          {item.status === 'new' ? 'Vyřízeno' : 'Vrátit mezi nové'}
        </Button>
      </div>
    </Card>
  );
}
