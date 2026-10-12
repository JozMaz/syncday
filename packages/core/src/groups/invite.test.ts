import { describe, expect, it } from 'vitest';
import {
  inviteExpiry,
  inviteLink,
  inviteMessage,
  isEmail,
  isInviteUsable,
  normaliseEmail,
} from './invite';

describe('normaliseEmail', () => {
  it('lowercases and trims so an invite matches on sign-in', () => {
    expect(normaliseEmail('  Josh@Example.COM ')).toBe('josh@example.com');
  });

  it('leaves dots and plus tags alone', () => {
    expect(normaliseEmail('a.b+tag@example.com')).toBe('a.b+tag@example.com');
  });
});

describe('isEmail', () => {
  it('accepts an ordinary address', () => {
    expect(isEmail('josh@example.com')).toBe(true);
  });

  it('rejects what is plainly not one', () => {
    expect(isEmail('josh')).toBe(false);
    expect(isEmail('josh@example')).toBe(false);
    expect(isEmail('josh @example.com')).toBe(false);
    expect(isEmail('')).toBe(false);
    expect(isEmail('josh@example..com')).toBe(false);
  });

  it('accepts subdomains', () => {
    expect(isEmail('josh@mail.example.co.uk')).toBe(true);
  });

  it('refuses an address longer than SMTP allows', () => {
    expect(isEmail(`${'a'.repeat(250)}@example.com`)).toBe(false);
  });

  it('answers at once for input built to make the pattern backtrack', () => {
    const started = Date.now();
    expect(isEmail(`a@${'.'.repeat(200_000)}@`)).toBe(false);
    expect(isEmail(`a@${'a.'.repeat(100_000)}`)).toBe(false);
    expect(Date.now() - started).toBeLessThan(200);
  });
});

describe('isInviteUsable', () => {
  const now = new Date('2026-08-25T10:00:00.000Z');
  const future = '2026-09-01T10:00:00.000Z';
  const past = '2026-08-01T10:00:00.000Z';

  it('accepts a pending invite that has not expired', () => {
    expect(isInviteUsable({ status: 'pending', expiresAt: future }, now)).toBe(true);
  });

  it('refuses an expired one', () => {
    expect(isInviteUsable({ status: 'pending', expiresAt: past }, now)).toBe(false);
  });

  it('refuses one already used or pulled back', () => {
    expect(isInviteUsable({ status: 'accepted', expiresAt: future }, now)).toBe(false);
    expect(isInviteUsable({ status: 'revoked', expiresAt: future }, now)).toBe(false);
  });
});

describe('inviteExpiry', () => {
  it('lands two weeks out', () => {
    const from = new Date('2026-08-25T10:00:00.000Z');
    expect(inviteExpiry(from).toISOString()).toBe('2026-09-08T10:00:00.000Z');
  });
});

describe('inviteLink', () => {
  it('builds a deep link the app can open', () => {
    expect(inviteLink('abc123')).toBe('syncday://invite/abc123');
  });
});

describe('inviteMessage', () => {
  it('names who is inviting when it knows', () => {
    const text = inviteMessage('Family', 'syncday://invite/x', 'Josh');
    expect(text).toContain('Josh invited you');
    expect(text).toContain('Family');
    expect(text).toContain('syncday://invite/x');
  });

  it('stays sensible when the inviter has no name yet', () => {
    expect(inviteMessage('Family', 'link', null)).toContain('You are invited');
  });
});
