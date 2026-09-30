import { describe, expect, it } from 'vitest';
import { pushRoute } from './pushRoute';

describe('pushRoute', () => {
  it('opens the group an announcement or new member belongs to', () => {
    expect(pushRoute({ type: 'note', groupId: 'g1' })).toEqual({
      pathname: '/group/[id]',
      params: { id: 'g1' },
    });
    expect(pushRoute({ type: 'member', groupId: 'g1' })).toEqual({
      pathname: '/group/[id]',
      params: { id: 'g1' },
    });
  });

  it('opens a new shared event, or today without one', () => {
    expect(pushRoute({ type: 'event', ruleId: 'r1' })).toEqual({
      pathname: '/event/[id]',
      params: { id: 'r1' },
    });
    expect(pushRoute({ type: 'event' })).toBe('/');
  });

  it('sends invites to settings, where pending ones are listed', () => {
    expect(pushRoute({ type: 'invite' })).toBe('/settings');
  });

  it('ignores anything it does not know', () => {
    expect(pushRoute({})).toBeNull();
  });
});
