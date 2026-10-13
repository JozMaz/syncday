import { describe, expect, it } from 'vitest';
import { canCreateGroup, canInvite, canJoin, groupLimits, seatsLeft } from './limits';
import { groupColour } from './types';
import { isPro } from '../entitlements';

describe('group limits', () => {
  it('lets a free owner run one group of three', () => {
    expect(groupLimits('free')).toEqual({ maxOwnedGroups: 1, maxMembers: 3 });
    expect(canCreateGroup('free', 0)).toBe(true);
    expect(canCreateGroup('free', 1)).toBe(false);
  });

  it('counts pending invitations against the seats', () => {
    expect(canInvite('free', { members: 1, pending: 1 })).toBe(true);
    expect(canInvite('free', { members: 1, pending: 2 })).toBe(false);
    expect(seatsLeft('free', { members: 2, pending: 0 })).toBe(1);
  });

  it('gives pro owners any number of family-sized groups', () => {
    expect(canCreateGroup('pro', 40)).toBe(true);
    expect(canInvite('pro', { members: 6, pending: 1 })).toBe(true);
    expect(canInvite('pro', { members: 6, pending: 2 })).toBe(false);
  });

  it('gives team owners groups of up to 50 and everything pro has', () => {
    expect(canCreateGroup('team', 40)).toBe(true);
    expect(canInvite('team', { members: 45, pending: 4 })).toBe(true);
    expect(canInvite('team', { members: 45, pending: 5 })).toBe(false);
    expect(isPro('team')).toBe(true);
    expect(isPro('free')).toBe(false);
  });

  it('keeps a downgraded group as it is but lets nobody new in', () => {
    expect(canJoin('free', 5)).toBe(false);
    expect(canJoin('free', 2)).toBe(true);
  });
});

describe('groupColour', () => {
  it('is stable and never grey', () => {
    expect(groupColour({ id: 'abc' })).toBe(groupColour({ id: 'abc' }));
    const colours = new Set(Array.from({ length: 50 }, (_, i) => groupColour({ id: `g${i}` })));
    expect([...colours].some((c) => ['slate', 'graphite', 'sand', 'brown'].includes(c))).toBe(false);
  });
});
