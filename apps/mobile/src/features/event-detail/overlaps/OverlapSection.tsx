import type { LocalDate } from '@scheduler/core';
import { t } from '@/i18n';
import { FormBlock, FormGroup, Section } from '@/ui';
import { OverlapRow } from './OverlapRow';
import { OverlapBar } from './OverlapBar';
import { useEventOverlaps } from './useEventOverlaps';

/** Shown only when the occurrence clashes with something on its day. */
export function OverlapSection({ ruleId, date }: { ruleId: string; date: LocalDate }) {
  const overlaps = useEventOverlaps(ruleId, date);
  if (!overlaps || overlaps.entries.length === 0) return null;

  const count = overlaps.entries.length;

  return (
    <Section
      title={count === 1 ? t('overlap.titleOne') : t('overlap.titleMany', { count })}
      footer={t('overlap.footer')}
    >
      <FormGroup>
        <FormBlock>
          <OverlapBar overlaps={overlaps} />
        </FormBlock>
        {overlaps.entries.map((entry) => (
          <OverlapRow key={entry.segment.key} entry={entry} />
        ))}
      </FormGroup>
    </Section>
  );
}
