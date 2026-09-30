import { describe, expect, it } from 'vitest';
import { withoutNulls } from './withoutNulls';

describe('withoutNulls', () => {
  it('drops null keys at every depth, arrays included', () => {
    expect(
      withoutNulls({
        current: null,
        next: { title: 'Lunch', startsIn: null },
        rest: [{ title: 'Gym', startsIn: null }],
        emptyLabel: 'Nothing',
      }),
    ).toEqual({ next: { title: 'Lunch' }, rest: [{ title: 'Gym' }], emptyLabel: 'Nothing' });
  });

  it('keeps falsy values that are not null', () => {
    expect(withoutNulls({ locked: false, progress: 0, message: '' })).toEqual({
      locked: false,
      progress: 0,
      message: '',
    });
  });
});
