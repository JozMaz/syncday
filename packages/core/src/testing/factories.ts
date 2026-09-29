import type {
  Activity,
  ColorKey,
  DaySegment,
  DetailScope,
  Frequency,
  OccurrenceOverride,
  OverrideStatus,
  Reminder,
  ScheduleRule,
} from '../domain';
import type { LocalDate } from '../time';

const META = {
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
};

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${(counter += 1)}`;

export function resetIds(): void {
  counter = 0;
}

export function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    ...META,
    id: nextId('activity'),
    name: 'Work',
    symbol: 'laptopcomputer',
    color: 'blue' as ColorKey,
    defaultDurationMin: 60,
    sortOrder: 0,
    isArchived: false,
    groupId: null,
    authorId: null,
    ...overrides,
  };
}

export function makeRule(overrides: Partial<ScheduleRule> = {}): ScheduleRule {
  return {
    ...META,
    id: nextId('rule'),
    activityId: 'activity-1',
    title: null,
    notes: null,
    startMinute: 540,
    durationMin: 60,
    freq: 'none' as Frequency,
    detailScope: 'series' as DetailScope,
    interval: 1,
    byWeekday: null,
    byMonthDay: null,
    startDate: '2026-08-24' as LocalDate,
    untilDate: null,
    priority: 'none',
    groupId: null,
    authorId: null,
    assigneeId: null,
    ...overrides,
  };
}

export function makeOverride(overrides: Partial<OccurrenceOverride> = {}): OccurrenceOverride {
  return {
    ...META,
    id: nextId('override'),
    ruleId: 'rule-1',
    occurrenceDate: '2026-08-24' as LocalDate,
    status: 'modified' as OverrideStatus,
    startMinute: null,
    durationMin: null,
    activityId: null,
    title: null,
    notes: null,
    priority: null,
    ...overrides,
  };
}

export function makeReminder(overrides: Partial<Reminder> = {}): Reminder {
  return {
    ...META,
    id: nextId('reminder'),
    ruleId: 'rule-1',
    anchor: 'start',
    offsetMin: -5,
    enabled: true,
    ...overrides,
  };
}

export function makeSegment(overrides: Partial<DaySegment> = {}): DaySegment {
  const startMinute = overrides.startMinute ?? 540;
  return {
    key: nextId('segment'),
    occurrenceKey: nextId('occurrence'),
    ruleId: 'rule-1',
    activityId: 'activity-1',
    date: '2026-08-24',
    occurrenceDate: '2026-08-24',
    startMinute,
    endMinute: startMinute + 60,
    title: null,
    notes: null,
    priority: 'none',
    isOverridden: false,
    groupId: null,
    authorId: null,
    assigneeId: null,
    continuesFromPrevDay: false,
    continuesToNextDay: false,
    ...overrides,
  };
}

export function makeSegments(ranges: [number, number][]): DaySegment[] {
  return ranges.map(([startMinute, endMinute]) => makeSegment({ startMinute, endMinute }));
}
