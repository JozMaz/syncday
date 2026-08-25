import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  toProfilePayload,
  toRegistrationPayload,
  validateCredentials,
  validateNewPassword,
  validateProfile,
  validateRegistration,
  type RegistrationInput,
} from './credentials';

const form = (over: Partial<RegistrationInput> = {}): RegistrationInput => ({
  email: 'josh@example.com',
  password: 'correct horse',
  confirmPassword: 'correct horse',
  ...over,
});

describe('validateRegistration', () => {
  it('accepts a filled-in form', () => {
    expect(validateRegistration(form())).toEqual({});
  });

  it('does not ask for a name, which the profile step collects', () => {
    expect(Object.keys(validateRegistration(form()))).toEqual([]);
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
    const errors = validateRegistration({ email: 'nope', password: 'x', confirmPassword: 'y' });
    expect(Object.keys(errors).sort()).toEqual(['confirmPassword', 'email', 'password']);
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

describe('validateProfile', () => {
  it('accepts a filled-in name', () => {
    expect(validateProfile({ firstName: 'Josh', lastName: 'Mazur' })).toEqual({});
  });

  it('wants both halves', () => {
    expect(validateProfile({ firstName: '', lastName: 'Mazur' }).firstName).toBeDefined();
    expect(validateProfile({ firstName: 'Josh', lastName: '  ' }).lastName).toBeDefined();
  });

  it('rejects an absurdly long name', () => {
    expect(validateProfile({ firstName: 'x'.repeat(81), lastName: 'Mazur' }).firstName)
      .toBeDefined();
  });
});

describe('toProfilePayload', () => {
  it('trims what the provider or the person typed', () => {
    expect(toProfilePayload({ firstName: ' Josh ', lastName: ' Mazur ' })).toEqual({
      firstName: 'Josh',
      lastName: 'Mazur',
    });
  });
});

describe('toRegistrationPayload', () => {
  it('normalises the address', () => {
    expect(toRegistrationPayload(form({ email: '  JOSH@Example.COM ' }))).toMatchObject({
      email: 'josh@example.com',
    });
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

describe('validateNewPassword', () => {
  it('accepts a matching pair', () => {
    expect(validateNewPassword({ password: 'correct horse', confirmPassword: 'correct horse' }))
      .toEqual({});
  });

  it('holds it to the same length as registration', () => {
    expect(validateNewPassword({ password: 'short', confirmPassword: 'short' }).password)
      .toBeDefined();
  });

  it('catches a mistyped confirmation', () => {
    expect(validateNewPassword({ password: 'correct horse', confirmPassword: 'other' })
      .confirmPassword).toBeDefined();
  });

  it('asks for the confirmation when it is missing', () => {
    expect(validateNewPassword({ password: 'correct horse', confirmPassword: '' })
      .confirmPassword).toBeDefined();
  });
});
