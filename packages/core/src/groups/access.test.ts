import { describe, expect, it } from 'vitest';
import {
  accessLookup,
  canEditShared,
  canManageGroup,
  canMoveShared,
  canWriteEvents,
  describeAccess,
  type GroupAccess,
} from './access';
import type { EventPolicy, GroupRole } from './types';

const access = (policy: EventPolicy, role: GroupRole): GroupAccess => ({
  groupId: 'g1',
  policy,
  role,
});

describe('canWriteEvents', () => {
  it('lets the owner write whatever the policy says', () => {
    expect(canWriteEvents(access('owner', 'owner'))).toBe(true);
    expect(canWriteEvents(access('editors', 'owner'))).toBe(true);
    expect(canWriteEvents(access('everyone', 'owner'))).toBe(true);
  });

  it('locks everyone else out under the owner-only policy', () => {
    expect(canWriteEvents(access('owner', 'editor'))).toBe(false);
    expect(canWriteEvents(access('owner', 'member'))).toBe(false);
  });

  it('admits only chosen editors under the editors policy', () => {
    expect(canWriteEvents(access('editors', 'editor'))).toBe(true);
    expect(canWriteEvents(access('editors', 'member'))).toBe(false);
  });

  it('admits every member under the open policy', () => {
    expect(canWriteEvents(access('everyone', 'editor'))).toBe(true);
    expect(canWriteEvents(access('everyone', 'member'))).toBe(true);
  });

  it('refuses someone who is not in the group at all', () => {
    expect(canWriteEvents(undefined)).toBe(false);
  });
});

describe('canManageGroup', () => {
  it('is the owner alone', () => {
    expect(canManageGroup(access('everyone', 'owner'))).toBe(true);
    expect(canManageGroup(access('everyone', 'editor'))).toBe(false);
    expect(canManageGroup(access('everyone', 'member'))).toBe(false);
    expect(canManageGroup(undefined)).toBe(false);
  });
});

describe('canEditShared', () => {
  const lookup = accessLookup([access('editors', 'editor')]);

  it('lets someone edit their own personal event', () => {
    expect(canEditShared({ groupId: null, authorId: 'me' }, 'me', lookup)).toBe(true);
  });

  it('refuses a personal event that belongs to someone else', () => {
    expect(canEditShared({ groupId: null, authorId: 'other' }, 'me', lookup)).toBe(false);
  });

  it('accepts a row written before the account existed', () => {
    expect(canEditShared({ groupId: null, authorId: null }, 'me', lookup)).toBe(true);
  });

  it('lets a group writer edit an event someone else added', () => {
    expect(canEditShared({ groupId: 'g1', authorId: 'other' }, 'me', lookup)).toBe(true);
  });

  it('refuses a group event when the policy shuts the viewer out', () => {
    const readOnly = accessLookup([access('owner', 'member')]);
    expect(canEditShared({ groupId: 'g1', authorId: 'me' }, 'me', readOnly)).toBe(false);
  });

  it('refuses a group the viewer is not in, even for their own row', () => {
    expect(canEditShared({ groupId: 'other-group', authorId: 'me' }, 'me', lookup)).toBe(false);
  });
});

describe('canMoveShared', () => {
  const writable = accessLookup([
    { groupId: 'writable', policy: 'everyone', role: 'member' },
    { groupId: 'readonly', policy: 'owner', role: 'member' },
  ]);

  it('shares a personal event into a group the viewer can write', () => {
    expect(
      canMoveShared({ groupId: null, authorId: 'me' }, 'writable', 'me', writable),
    ).toBe(true);
  });

  it('refuses pushing an event into a group the viewer only reads', () => {
    expect(
      canMoveShared({ groupId: null, authorId: 'me' }, 'readonly', 'me', writable),
    ).toBe(false);
  });

  it('pulls a group event back to personal when the viewer can edit it', () => {
    expect(
      canMoveShared({ groupId: 'writable', authorId: 'other' }, null, 'me', writable),
    ).toBe(true);
  });

  it('refuses to move an event the viewer cannot edit in the first place', () => {
    expect(
      canMoveShared({ groupId: 'readonly', authorId: 'other' }, null, 'me', writable),
    ).toBe(false);
  });

  it('still refuses a no-op move when the viewer cannot edit the row', () => {
    expect(
      canMoveShared({ groupId: 'readonly', authorId: 'me' }, 'readonly', 'me', writable),
    ).toBe(false);
  });

  it('allows a no-op move the viewer could make anyway', () => {
    expect(
      canMoveShared({ groupId: 'writable', authorId: 'me' }, 'writable', 'me', writable),
    ).toBe(true);
  });
});

describe('describeAccess', () => {
  it('tells a writer they can add events', () => {
    expect(describeAccess(access('everyone', 'member')).canWrite).toBe(true);
  });

  it('tells a reader they can only look', () => {
    const described = describeAccess(access('owner', 'member'));
    expect(described.canWrite).toBe(false);
    expect(described.canManage).toBe(false);
    expect(described.summary).toBe('You can view events');
  });
});
