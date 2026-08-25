import { hasErrors } from '@scheduler/core';
import { useCallback, useState } from 'react';
import { ApiError, useSession, type Account } from '@/sync';

/**
 * Runs the shared validation, then the request, and folds whatever the server
 * complains about back onto the same fields. The rules live in `core` and run
 * on both sides, so a field the form highlights is a field the server rejected.
 */
export function useAuthForm<T extends object>(
  initial: T,
  validate: (input: T) => Partial<Record<keyof T, string>>,
  submit: (input: T) => Promise<Account>,
) {
  const session = useSession();
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    // Clearing as they type stops a message lingering over a field they fixed.
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }, []);

  const run = useCallback(async () => {
    const found = validate(values);
    setErrors(found);
    setMessage(null);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      session.adopt(await submit(values));
    } catch (cause) {
      if (cause instanceof ApiError && cause.fields) {
        setErrors(cause.fields as Partial<Record<keyof T, string>>);
        setMessage(null);
      } else {
        setMessage(cause instanceof Error ? cause.message : String(cause));
      }
    } finally {
      setBusy(false);
    }
  }, [values, validate, submit, session]);

  return { values, errors, message, busy, set, run };
}
