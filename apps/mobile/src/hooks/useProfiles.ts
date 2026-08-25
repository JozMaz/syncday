import {
  displayName,
  initials,
  profileColour,
  type ColorKey,
  type Profile,
} from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { profilesQuery, toProfile } from '@/db';
import { avatarSource } from '@/sync';

export interface ProfilesState {
  byId: Map<string, Profile>;
  nameOf: (userId: string | null | undefined) => string;
  initialsOf: (userId: string | null | undefined) => string;
  /** Their disc colour, falling back to the one their id was given. */
  colourOf: (userId: string | null | undefined) => ColorKey;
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
      colourOf: (userId) =>
        profileColour({ id: userId ?? '', color: byId.get(userId ?? '')?.color ?? null }),
    };
  }, [data]);
}
