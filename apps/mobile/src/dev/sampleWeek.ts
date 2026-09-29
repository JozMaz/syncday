import type { Frequency, Priority, Weekday } from '@scheduler/core';

export interface SampleEvent {
  activity: string;
  title?: string;
  start: string;
  minutes: number;
  freq: Frequency;
  weekdays?: Weekday[];
  /** Days from this week's Monday, for one-off events. */
  dayOffset?: number;
  priority?: Priority;
  checklist?: string[];
  /** Key into SAMPLE_GROUPS; personal when absent. */
  group?: SampleGroupKey;
}

export type SampleGroupKey = 'family' | 'team' | 'club';

/** An ordinary week: work on weekdays, training three times, a few one-offs. */
export const SAMPLE_WEEK: readonly SampleEvent[] = [
  { activity: 'Sleep', start: '23:00', minutes: 480, freq: 'daily' },
  { activity: 'Breakfast', start: '07:15', minutes: 30, freq: 'daily' },
  { activity: 'Work', start: '09:00', minutes: 480, freq: 'weekly', weekdays: [1, 2, 3, 4, 5] },
  { activity: 'Lunch', start: '12:30', minutes: 45, freq: 'weekly', weekdays: [1, 2, 3, 4, 5] },
  {
    activity: 'Meeting',
    title: 'Team stand-up',
    start: '09:30',
    minutes: 15,
    freq: 'weekly',
    weekdays: [1, 2, 3, 4, 5],
  },
  {
    activity: 'Gym',
    start: '18:00',
    minutes: 75,
    freq: 'weekly',
    weekdays: [1, 3, 5],
    checklist: ['Warm up', 'Squats 5×5', 'Stretch'],
  },
  { activity: 'Run', start: '08:30', minutes: 45, freq: 'weekly', weekdays: [6] },
  { activity: 'Study', title: 'Spanish', start: '19:30', minutes: 45, freq: 'weekly', weekdays: [2, 4] },
  { activity: 'Dinner', start: '19:00', minutes: 45, freq: 'daily' },
  {
    activity: 'Meeting',
    title: 'Quarterly review',
    start: '14:00',
    minutes: 90,
    freq: 'none',
    dayOffset: 3,
    priority: 'high',
    checklist: ['Slides', 'Numbers from finance', 'Book the room'],
  },
  { activity: 'Drive', title: 'Visit parents', start: '10:00', minutes: 120, freq: 'none', dayOffset: 6 },
  { activity: 'Focus', title: 'Deep work', start: '15:00', minutes: 90, freq: 'weekly', weekdays: [1, 3] },
];

/** Share of past days each habit hit its goal, so streaks and misses both show. */
export const SAMPLE_HABITS = [
  { name: 'Water', hitRate: 0.85 },
  { name: 'Steps', hitRate: 0.6 },
  { name: 'Reading', hitRate: 0.7 },
] as const;
