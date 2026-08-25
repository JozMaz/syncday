import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { type ReactNode, useEffect, useState } from 'react';
import migrations from '../../drizzle/migrations';
import { db } from './client';
import { ensureSettings, seedDefaultActivities } from './repositories';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error) => void;
}

export function DatabaseGate({ children, fallback = null, onError }: Props) {
  const { success, error } = useMigrations(db, migrations);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (!success) return;
    void (async () => {
      await ensureSettings();
      await seedDefaultActivities();
      setSeeded(true);
    })();
  }, [success]);

  useEffect(() => {
    if (error) onError?.(error);
  }, [error, onError]);

  if (error || !success || !seeded) return <>{fallback}</>;
  return <>{children}</>;
}
