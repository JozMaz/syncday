import { describe, expect, it } from 'vitest';
import { summarizeRsvp, type EventResponse } from './rsvp';

const answer = (authorId: string | null, value: EventResponse['answer'], updatedAt = '2026-09-29T10:00:00Z'): EventResponse => ({
  id: `${authorId}-${updatedAt}`,
  ruleId: 'practice',
  occurrenceDate: '2026-10-01',
  answer: value,
  groupId: 'club',
  authorId,
  createdAt: updatedAt,
  updatedAt,
  deletedAt: null,
});

describe('summarizeRsvp', () => {
  it('groups people by their latest answer', () => {
    const { summary, mine } = summarizeRsvp(
      [
        answer('anna', 'going'),
        answer('petr', 'maybe'),
        answer('petr', 'no', '2026-09-29T11:00:00Z'),
        answer(null, 'going'),
      ],
      'practice',
      '2026-10-01',
      'me',
    );
    expect(summary).toEqual({ going: ['anna', 'me'], maybe: [], no: ['petr'] });
    expect(mine).toBe('going');
  });

  it('ignores other days', () => {
    expect(summarizeRsvp([answer('anna', 'going')], 'practice', '2026-10-08', 'me').summary.going).toEqual([]);
  });
});
