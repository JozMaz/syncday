import type { SampleEvent, SampleGroupKey } from './sampleWeek';

export const SAMPLE_GROUPS: Record<SampleGroupKey, string> = {
  family: 'Novák family',
  team: 'Product team',
  club: 'Riverside runners',
};

/** Shared plans that overlap the personal week the way real ones do. */
export const SAMPLE_GROUP_EVENTS: readonly SampleEvent[] = [
  { group: 'family', activity: 'Drive', title: 'School run', start: '07:45', minutes: 30, freq: 'weekly', weekdays: [1, 2, 3, 4, 5] },
  { group: 'family', activity: 'Drive', title: 'Pick up the kids', start: '15:30', minutes: 30, freq: 'weekly', weekdays: [1, 3, 5] },
  { group: 'family', activity: 'Dinner', title: 'Family dinner', start: '18:30', minutes: 60, freq: 'weekly', weekdays: [0, 6] },
  {
    group: 'family',
    activity: 'Break',
    title: 'Groceries',
    start: '10:00',
    minutes: 60,
    freq: 'weekly',
    weekdays: [6],
    checklist: ['Milk', 'Bread', 'Vegetables', 'Coffee'],
  },
  { group: 'team', activity: 'Meeting', title: 'Sprint planning', start: '10:00', minutes: 60, freq: 'weekly', weekdays: [1] },
  { group: 'team', activity: 'Meeting', title: '1:1 with Petra', start: '11:00', minutes: 30, freq: 'weekly', weekdays: [3] },
  { group: 'team', activity: 'Meeting', title: 'Design review', start: '13:30', minutes: 45, freq: 'weekly', weekdays: [2, 4] },
  { group: 'team', activity: 'Meeting', title: 'Release sync', start: '14:00', minutes: 30, freq: 'weekly', weekdays: [4] },
  { group: 'team', activity: 'Meeting', title: 'Client call', start: '16:00', minutes: 45, freq: 'weekly', weekdays: [4], priority: 'high' },
  { group: 'team', activity: 'Lunch', title: 'Team lunch', start: '12:30', minutes: 60, freq: 'weekly', weekdays: [5] },
  { group: 'club', activity: 'Run', title: 'Interval session', start: '18:30', minutes: 60, freq: 'weekly', weekdays: [2, 4] },
  { group: 'club', activity: 'Run', title: 'Long run', start: '08:00', minutes: 90, freq: 'weekly', weekdays: [0] },
];
