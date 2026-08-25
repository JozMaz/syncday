import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  toRegistrationPayload,
  validateCredentials,
  validateRegistration,
  type RegistrationInput,
} from './credentials';

const form = (over: Partial<RegistrationInput> = {}): RegistrationInput => ({
  firstName: 'Josh',
  lastName: 'Mazur',
  email: 'josh@example.com',
  password: 'correct horse',
  confirmPassword: 'correct horse',
  ...over,
});

describe('validateRegistration', () => {
  it('accepts a filled-in form', () => {
    expect(validateRegistration(form())).toEqual({});
  });

  it('wants both names', () => {
    expect(validateRegistration(form({ firstName: '' })).firstName).toBeDefined();
    expect(validateRegistration(form({ lastName: '  ' })).lastName).toBeDefined();
  });

  it('rejects a name that is only spaces', () => {
    expect(validateRegistration(form({ firstName: '   ' })).firstName).toBeDefined();
  });

  it('rejects an absurdly long name', () => {
    expect(validateRegistration(form({ lastName: 'x'.repeat(81) })).lastName).toBeDefined();
  });

  it('checks the address looks like one', () => {
    expect(validateRegistration(form({ email: 'josh' })).email).toBeDefined();
    expect(validateRegistration(form({ email: '' })).email).toBeDefined();
  });

  it('holds the password to a minimum length', () => {
    expect(validateRegistration(form({ password: 'short', confirmPassword: 'short' })).password)
      .toBeDefined();
  });

  it('refuses a password of nothing but spaces', () => {
    const spaces = ' '.repeat(12);
    expect(validateRegistration(form({ password: spaces, confirmPassword: spaces })).password)
      .toBeDefined();
  });

  it('catches a mistyped confirmation', () => {
    expect(validateRegistration(form({ confirmPassword: 'something else' })).confirmPassword)
      .toBeDefined();
  });

  it('asks for the confirmation when it is missing', () => {
    expect(validateRegistration(form({ confirmPassword: '' })).confirmPassword).toBeDefined();
  });

  it('reports every bad field at once rather than one at a time', () => {
    const errors = validateRegistration({
      firstName: '',
      lastName: '',
      email: 'nope',
      password: 'x',
      confirmPassword: 'y',
    });
    expect(Object.keys(errors).sort()).toEqual([
      'confirmPassword',
      'email',
      'firstName',
      'lastName',
      'password',
    ]);
  });

  it('keeps a password with spaces inside it', () => {
    expect(validateRegistration(form({ password: 'a b c d e', confirmPassword: 'a b c d e' })))
      .toEqual({});
  });
});

describe('validateCredentials', () => {
  it('accepts an address and a password', () => {
    expect(validateCredentials({ email: 'josh@example.com', password: 'x' })).toEqual({});
  });

  it('does not impose the registration rules on signing in', () => {
    // An account made before the rules changed must still be able to get in.
    expect(validateCredentials({ email: 'josh@example.com', password: 'old' })).toEqual({});
  });

  it('still wants a valid address', () => {
    expect(validateCredentials({ email: 'josh', password: 'x' }).email).toBeDefined();
  });

  it('wants a password', () => {
    expect(validateCredentials({ email: 'josh@example.com', password: '' }).password).toBeDefined();
  });
});

describe('toRegistrationPayload', () => {
  it('trims the names and normalises the address', () => {
    expect(
      toRegistrationPayload(form({ firstName: ' Josh ', email: '  JOSH@Example.COM ' })),
    ).toMatchObject({ firstName: 'Josh', email: 'josh@example.com' });
  });

  it('leaves the password exactly as typed', () => {
    expect(toRegistrationPayload(form({ password: '  spaces  ', confirmPassword: '  spaces  ' })).password)
      .toBe('  spaces  ');
  });

  it('does not carry the confirmation to the server', () => {
    expect(toRegistrationPayload(form())).not.toHaveProperty('confirmPassword');
  });
});

describe('hasErrors', () => {
  it('is false for a clean form', () => {
    expect(hasErrors({})).toBe(false);
  });

  it('is true once anything is wrong', () => {
    expect(hasErrors({ email: 'bad' })).toBe(true);
  });
});
