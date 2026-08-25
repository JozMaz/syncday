import { isEmail, normaliseEmail } from '../groups/invite';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 200;
export const NAME_MAX_LENGTH = 80;

/**
 * Creating the account asks for as little as possible; the name and photo come
 * afterwards, in a step Apple and Google can fill in on the person's behalf.
 */
export interface RegistrationInput {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface ProfileInput {
  firstName: string;
  lastName: string;
}

export type ProfileErrors = Partial<Record<keyof ProfileInput, string>>;

export type RegistrationErrors = Partial<Record<keyof RegistrationInput, string>>;

export interface NewPasswordInput {
  password: string;
  confirmPassword: string;
}

export type NewPasswordErrors = Partial<Record<keyof NewPasswordInput, string>>;

export interface CredentialsInput {
  email: string;
  password: string;
}

export type CredentialsErrors = Partial<Record<keyof CredentialsInput, string>>;

const required = (value: string) => value.trim().length > 0;

function nameError(value: string, label: string): string | undefined {
  if (!required(value)) return `${label} is required`;
  if (value.trim().length > NAME_MAX_LENGTH) return `${label} is too long`;
  return undefined;
}

function passwordError(password: string): string | undefined {
  if (!password) return 'Choose a password';
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) return 'That password is too long';
  // A password of nothing but spaces passes a length check and then cannot be
  // typed back reliably.
  if (!password.trim()) return 'Choose a password';
  return undefined;
}

/**
 * The same rules run in the form and again on the server, so the field the
 * interface highlights is the field the server would have rejected.
 */
export function validateRegistration(input: RegistrationInput): RegistrationErrors {
  const errors: RegistrationErrors = {};

  if (!required(input.email)) errors.email = 'Email is required';
  else if (!isEmail(input.email)) errors.email = 'That does not look like an email address';

  const password = passwordError(input.password);
  if (password) errors.password = password;

  if (!input.confirmPassword) errors.confirmPassword = 'Repeat the password';
  else if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'The passwords do not match';
  }

  return errors;
}

/**
 * Choosing a password on its own — setting a new one after a reset. The same
 * rules registration applies, so a password that was allowed at sign-up is
 * allowed again here.
 */
export function validateNewPassword(input: NewPasswordInput): NewPasswordErrors {
  const errors: NewPasswordErrors = {};

  const password = passwordError(input.password);
  if (password) errors.password = password;

  if (!input.confirmPassword) errors.confirmPassword = 'Repeat the password';
  else if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'The passwords do not match';
  }

  return errors;
}

/** The second step: who the person is, once the account exists. */
export function validateProfile(input: ProfileInput): ProfileErrors {
  const errors: ProfileErrors = {};

  const first = nameError(input.firstName, 'First name');
  if (first) errors.firstName = first;

  const last = nameError(input.lastName, 'Last name');
  if (last) errors.lastName = last;

  return errors;
}

export function validateCredentials(input: CredentialsInput): CredentialsErrors {
  const errors: CredentialsErrors = {};

  if (!required(input.email)) errors.email = 'Email is required';
  else if (!isEmail(input.email)) errors.email = 'That does not look like an email address';

  if (!input.password) errors.password = 'Enter your password';

  return errors;
}

export const hasErrors = (errors: object): boolean => Object.keys(errors).length > 0;

/** What the server is handed once the form is happy. */
export function toRegistrationPayload(input: RegistrationInput) {
  return {
    email: normaliseEmail(input.email),
    password: input.password,
  };
}

export function toProfilePayload(input: ProfileInput) {
  return { firstName: input.firstName.trim(), lastName: input.lastName.trim() };
}
