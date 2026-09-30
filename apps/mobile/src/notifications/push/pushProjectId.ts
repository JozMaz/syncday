import Constants from 'expo-constants';

/** Expo issues push tokens per EAS project; without one there is nothing to register. */
export function pushProjectId(): string | null {
  const fromConfig = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  return Constants.easConfig?.projectId ?? fromConfig ?? null;
}
