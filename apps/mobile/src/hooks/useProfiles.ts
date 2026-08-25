import { displayName, initials, type Profile } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { profilesQuery, toProfile } from '@/db';
import { avatarSource } from '@/sync';

export interface ProfilesState {
  byId: Map<string, Profile>;
  nameOf: (userId: string | null | undefined) => string;
  initialsOf: (userId: string | null | undefined) => string;
}

export function useProfiles(): ProfilesState {
  const { data } = useLiveQuery(profilesQuery);

  return useMemo(() => {
    // Resolved here so nothing downstream has to know where an avatar is hosted.
    const byId = new Map(
      (data ?? []).map((row) => {
        const profile = toProfile(row);
        return [row.id, { ...profile, avatarUrl: avatarSource(profile.avatarUrl) }];
      }),
    );
    return {
      byId,
      nameOf: (userId) => displayName(userId ? byId.get(userId) : undefined),
      initialsOf: (userId) => initials(userId ? byId.get(userId) : undefined),
    };
  }, [data]);
}
