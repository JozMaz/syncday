import { describe, expect, it } from 'vitest';
import { RESERVED_SLOTS, mergePlans } from './budget';
import type { NotificationKind, PlannedNotification } from './plan';

const notes = (kind: NotificationKind, count: number, startMs = 0): PlannedNotification[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${kind}-${i}`,
    kind,
    fireAt: new Date(startMs + i * 60_000),
    title: kind,
    body: '',
    data: {},
  }));

describe('mergePlans', () => {
  it('gives events every slot when nothing else is planned', () => {
    expect(mergePlans({ event: notes('event', 80) }, 50)).toHaveLength(50);
  });

  it('holds habit slots even when events would fill the budget', () => {
    const merged = mergePlans({ event: notes('event', 80), habit: notes('habit', 30) }, 50);
    expect(merged).toHaveLength(50);
    expect(merged.filter((n) => n.kind === 'habit')).toHaveLength(RESERVED_SLOTS.habit);
  });

  it('hands unused reserved slots back to events', () => {
    const merged = mergePlans({ event: notes('event', 80), habit: notes('habit', 2) }, 50);
    expect(merged.filter((n) => n.kind === 'event')).toHaveLength(48);
  });

  it('keeps the earliest of each kind and returns them in time order', () => {
    const merged = mergePlans({ habit: notes('habit', 20, 1000), digest: notes('digest', 1) }, 50);
    expect(merged[0]?.kind).toBe('digest');
    expect(merged.map((n) => n.id)).toContain('habit-0');
    expect(merged.map((n) => n.id)).not.toContain('habit-19');
  });
});
