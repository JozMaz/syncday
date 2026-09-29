import type { NativeStackNavigationOptions } from 'expo-router';
import type { HeaderAction, HeaderActionSets } from './headerActions.types';
import { HeaderIconButtons } from './HeaderIconButtons';

export type { HeaderAction, HeaderActionSets } from './headerActions.types';

const inHeader = (actions: HeaderAction[] | undefined) =>
  actions?.filter((action) => !action.floating) ?? [];

export function headerActions({ left, right }: HeaderActionSets): NativeStackNavigationOptions {
  const leading = inHeader(left);
  const trailing = inHeader(right);

  return {
    ...(leading.length ? { headerLeft: () => <HeaderIconButtons actions={leading} /> } : null),
    ...(trailing.length ? { headerRight: () => <HeaderIconButtons actions={trailing} /> } : null),
  };
}
