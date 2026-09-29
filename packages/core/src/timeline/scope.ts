import type { DaySegment, Id } from '../domain';

/** Everything, only personal events, or one group's. Group ids never collide with the words. */
export type Scope = 'all' | 'personal' | Id;

export function inScope(segment: Pick<DaySegment, 'groupId'>, scope: Scope): boolean {
  if (scope === 'all') return true;
  if (scope === 'personal') return segment.groupId === null;
  return segment.groupId === scope;
}

/** The group a new event created in this scope belongs to. */
export function scopeTarget(scope: Scope): Id | null {
  return scope === 'all' || scope === 'personal' ? null : scope;
}

/** A remembered scope for a group that is gone falls back to everything. */
export function resolveScope(stored: string | null, groupIds: readonly Id[]): Scope {
  if (stored === 'personal') return 'personal';
  if (stored && groupIds.includes(stored)) return stored;
  return 'all';
}
