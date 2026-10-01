import { describe, expect, it } from 'vitest';
import { makeActivity } from '../testing/factories';
import { findActivityNamed, findEquivalentActivity, mergeActivityChoices, sameActivityLook } from './activity';

describe('sameActivityLook', () => {
  const gym = makeActivity({ name: 'Gym', symbol: 'figure.run', color: 'red' });

  it('matches on name, icon and colour', () => {
    expect(sameActivityLook(gym, { name: 'Gym', symbol: 'figure.run', color: 'red' })).toBe(true);
  });

  it('ignores case and padding in the name', () => {
    expect(sameActivityLook(gym, { name: '  gym ', symbol: 'figure.run', color: 'red' })).toBe(
      true,
    );
  });

  it('separates two activities that only share a name', () => {
    expect(sameActivityLook(gym, { name: 'Gym', symbol: 'dumbbell', color: 'red' })).toBe(false);
    expect(sameActivityLook(gym, { name: 'Gym', symbol: 'figure.run', color: 'blue' })).toBe(
      false,
    );
  });
});

describe('mergeActivityChoices', () => {
  const shared = makeActivity({ id: 'shared', name: 'Gym', symbol: 'figure.run', color: 'red' });
  const mine = makeActivity({ id: 'mine', name: 'Gym', symbol: 'figure.run', color: 'red' });
  const other = makeActivity({ id: 'other', name: 'Study', symbol: 'book.fill', color: 'teal' });

  it('shows the group copy rather than a duplicate of it', () => {
    const merged = mergeActivityChoices([shared], [mine, other]);
    expect(merged.map((a) => a.id)).toEqual(['shared', 'other']);
  });

  it('keeps everything personal when the group has nothing yet', () => {
    expect(mergeActivityChoices([], [mine, other]).map((a) => a.id)).toEqual(['mine', 'other']);
  });

  it('puts the group\'s own activities first', () => {
    expect(mergeActivityChoices([shared], [other])[0]!.id).toBe('shared');
  });
});

describe('findEquivalentActivity', () => {
  it('finds nothing in an empty group', () => {
    expect(findEquivalentActivity([], makeActivity())).toBeUndefined();
  });
});

describe('findActivityNamed', () => {
  const work = makeActivity({ id: 'work', name: 'Work' });
  const groupWork = makeActivity({ id: 'group-work', name: 'Work', groupId: 'team' });

  it('matches regardless of case and stray spaces', () => {
    expect(findActivityNamed([work], '  work ', null)?.id).toBe('work');
    expect(findActivityNamed([work], 'Deep  work', null)).toBeUndefined();
  });

  it('keeps personal and group libraries apart', () => {
    expect(findActivityNamed([groupWork], 'Work', null)).toBeUndefined();
    expect(findActivityNamed([work, groupWork], 'Work', 'team')?.id).toBe('group-work');
  });

  it('ignores the activity being renamed and an empty name', () => {
    expect(findActivityNamed([work], 'Work', null, 'work')).toBeUndefined();
    expect(findActivityNamed([work], '  ', null)).toBeUndefined();
  });
});
