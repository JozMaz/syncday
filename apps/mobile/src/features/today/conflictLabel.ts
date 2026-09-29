import type { TranslationKey } from '@/i18n';

export interface ConflictName {
  title: string;
  group: string | null;
}

export interface ConflictLabel {
  key: TranslationKey;
  params: Record<string, string | number>;
}

/** Names the first clash, the group it belongs to, and how many more there are. */
export function conflictLabel(first: ConflictName, extra: number): ConflictLabel {
  if (extra > 0) return { key: 'today.overlapsMore', params: { title: first.title, count: extra } };
  if (first.group) {
    return { key: 'today.overlapsWithIn', params: { title: first.title, group: first.group } };
  }
  return { key: 'today.overlapsWith', params: { title: first.title } };
}
