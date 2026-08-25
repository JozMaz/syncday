import { displayName, initials, type Profile } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { profilesQuery, toProfile } from '@/db';

export interface ProfilesState {
  byId: Map<string, Profile>;
  nameOf: (userId: string | null | undefined) => string;
  initialsOf: (userId: string | null | undefined) => string;
}

export function useProfiles(): ProfilesState {
  const { data } = useLiveQuery(profilesQuery);

  return useMemo(() => {
    const byId = new Map((data ?? []).map((row) => [row.id, toProfile(row)]));
    return {
      byId,
      nameOf: (userId) => displayName(userId ? byId.get(userId) : undefined),
      initialsOf: (userId) => initials(userId ? byId.get(userId) : undefined),
    };
  }, [data]);
}
