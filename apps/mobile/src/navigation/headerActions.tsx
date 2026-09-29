import type { NativeStackNavigationOptions } from 'expo-router';
import type { HeaderActionSets } from './headerActions.types';
import { headerButton } from './headerItems';

export type { HeaderAction, HeaderActionSets } from './headerActions.types';

export function headerActions({ left, right }: HeaderActionSets): NativeStackNavigationOptions {
  return {
    ...(left ? { unstable_headerLeftItems: () => left.map(headerButton) } : null),
    ...(right ? { unstable_headerRightItems: () => right.map(headerButton) } : null),
  };
}
