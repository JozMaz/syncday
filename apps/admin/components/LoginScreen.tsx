'use client';

import { useState, type FormEvent } from 'react';
import { signIn } from '@/lib/api/client';
import { Button } from './Button';
import { Input } from './Input';

export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Přihlášení se nepovedlo');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form
        onSubmit={(event) => void submit(event)}
        className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <h1 className="text-2xl font-bold">Dayo Admin</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Přihlas se stejným e-mailem a heslem jako v appce.</p>
        <Input
          type="email"
          autoComplete="username"
          placeholder="E-mail"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <Input
          type="password"
          autoComplete="current-password"
          placeholder="Heslo"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
        <Button variant="primary" disabled={busy}>
          {busy ? 'Přihlašuji…' : 'Přihlásit'}
        </Button>
      </form>
    </div>
  );
}
