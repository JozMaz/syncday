'use client';

import { useEffect, useState } from 'react';
import { readTokens } from './api/session';

/** Null until mounted: the static page is built without a session to look at. */
export function useSignedIn(): boolean | null {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => setSignedIn(readTokens() !== null);
    update();
    window.addEventListener('dayo-admin.session', update);
    return () => window.removeEventListener('dayo-admin.session', update);
  }, []);

  return signedIn;
}
