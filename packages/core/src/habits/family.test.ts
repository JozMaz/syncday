import { describe, expect, it } from 'vitest';
import { makeHabit, makeLog } from '../testing/habits';
import { canEditHabit, isMyHabit, logsBy, memberProgress } from './family';

const access = (role: 'owner' | 'editor' | 'member', policy: 'owner' | 'editors' | 'everyone' = 'editors') => ({
  groupId: 'fam',
  role,
  policy,
});

describe('family habits', () => {
  it('is mine when personal, for everyone, or for me', () => {
    expect(isMyHabit(makeHabit(), 'kid')).toBe(true);
    expect(isMyHabit(makeHabit({ groupId: 'fam' }), 'kid')).toBe(true);
    expect(isMyHabit(makeHabit({ groupId: 'fam', assigneeId: 'kid' }), 'kid')).toBe(true);
    expect(isMyHabit(makeHabit({ groupId: 'fam', assigneeId: 'mum' }), 'kid')).toBe(false);
  });

  it('lets only those who run the group change a shared goal', () => {
    const shared = makeHabit({ groupId: 'fam', authorId: 'mum' });
    expect(canEditHabit(shared, 'mum', access('owner'))).toBe(true);
    expect(canEditHabit(shared, 'kid', access('member'))).toBe(false);
    expect(canEditHabit(makeHabit({ authorId: 'kid' }), 'kid', undefined)).toBe(true);
  });

  it('keeps each person to their own logs', () => {
    const logs = [makeLog({ authorId: 'kid' }), makeLog({ authorId: 'mum' }), makeLog({ authorId: null })];
    expect(logsBy(logs, 'kid')).toHaveLength(2);
  });

  it('reports progress for everyone a goal is for', () => {
    const habit = makeHabit({ groupId: 'fam', target: 1000 });
    const logs = [makeLog({ authorId: 'kid', amount: 500 }), makeLog({ authorId: 'dad', amount: 1000 })];
    expect(memberProgress(habit, ['kid', 'dad', 'mum'], logs, '2026-09-29')).toEqual([
      { userId: 'kid', total: 500, progress: 0.5 },
      { userId: 'dad', total: 1000, progress: 1 },
      { userId: 'mum', total: 0, progress: 0 },
    ]);
    const assigned = makeHabit({ groupId: 'fam', assigneeId: 'kid', target: 1000 });
    expect(memberProgress(assigned, ['kid', 'dad'], logs, '2026-09-29').map((p) => p.userId)).toEqual(['kid']);
  });
});
