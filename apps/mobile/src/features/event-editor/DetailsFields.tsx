import type { DetailScope, Frequency } from '@scheduler/core';
import { DetailScopePicker, DraftChecklist, NoteField } from '@/features/details';
import { Section } from '@/ui';
import type { DetailsLayer, EventDetailsState } from './useEventDetails';

interface Props {
  state: EventDetailsState;
  freq: Frequency;
  dateLabel: string | null;
  onChangeScope: (scope: DetailScope) => void;
  onChangeLayer: (scope: DetailScope, changes: Partial<DetailsLayer>) => void;
}

/**
 * A one-off has a single day, so it never shows the switch and always edits the
 * series layer — the same trick `freq: 'none'` uses elsewhere to avoid a second
 * code path for non-repeating events.
 */
export function DetailsFields({
  state,
  freq,
  dateLabel,
  onChangeScope,
  onChangeLayer,
}: Props) {
  const repeats = freq !== 'none';
  const scope: DetailScope = repeats ? state.scope : 'series';
  const layer = state[scope];

  return (
    <>
      {repeats ? (
        <DetailScopePicker value={scope} dateLabel={dateLabel} onChange={onChangeScope} />
      ) : null}

      <Section title="Note">
        <NoteField
          value={layer.notes}
          onChange={(notes) => onChangeLayer(scope, { notes })}
        />
      </Section>

      <Section title="Checklist">
        <DraftChecklist
          items={layer.checklist}
          onChange={(checklist) => onChangeLayer(scope, { checklist })}
        />
      </Section>
    </>
  );
}
