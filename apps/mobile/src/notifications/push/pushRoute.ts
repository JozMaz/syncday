import type { Href } from 'expo-router';

export interface PushData {
  type?: 'invite' | 'member' | 'event' | 'note';
  groupId?: string;
  ruleId?: string;
}

/** Where tapping a server notification should land. */
export function pushRoute(data: PushData): Href | null {
  switch (data.type) {
    case 'invite':
      return '/settings';
    case 'event':
      return data.ruleId ? { pathname: '/event/[id]', params: { id: data.ruleId } } : '/';
    case 'member':
    case 'note':
      return data.groupId ? { pathname: '/group/[id]', params: { id: data.groupId } } : null;
    default:
      return null;
  }
}
