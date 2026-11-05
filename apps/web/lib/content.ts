import type { Feature } from '@/components/FeatureGrid';
import type { IconName } from '@/components/Icon';

export interface TodayFeature {
  title: string;
  body: string;
  alt: string;
  pro?: boolean;
  image: string;
}

/** What the Today section shows, one screenshot each. */
export const today: TodayFeature[] = [
  {
    title: "Now, and what's next.",
    body: "What's on, how much of it is left and what comes after. Mark it done, skip it or start a focus session.",
    alt: 'Today, with Sprint planning on now and 40 minutes left.',
    image: '/img/today.webp',
  },
  {
    title: 'Free time you can actually see.',
    body: "Gaps show up sized to the minute. Tap Fill for what usually fits, and carry over yesterday's unfinished plans.",
    alt: 'A day in blocks, with 15 and 45 minutes of free time marked between plans.',
    pro: true,
    image: '/img/today-afternoon.webp',
  },
  {
    title: 'Notes worth reading.',
    body: 'A proper brief with headings, lists, colours and code, and a checklist with sub-tasks.',
    alt: 'An event with a formatted agenda and a checklist.',
    image: '/img/detail.webp',
  },
  {
    title: 'Clashes, caught early.',
    body: 'When plans overlap, the event shows which ones and by how long, on a little timeline.',
    alt: 'An event showing that it overlaps three others, on a timeline.',
    image: '/img/detail-hero.webp',
  },
  {
    title: 'See how it went.',
    body: 'What got done, your best day, time spent in focus and a streak for every habit.',
    alt: 'Insights for the month: 93 of 109 plans done, with a streak for each habit.',
    pro: true,
    image: '/img/insights-month.webp',
  },
];

export interface GroupKind {
  name: string;
  accent: string;
  points: { text: string; pro?: boolean }[];
}

export const groupKinds: GroupKind[] = [
  {
    name: 'Family',
    accent: '#e25596',
    points: [
      { text: 'One calendar for the whole household' },
      { text: "School runs and dinners, with who they're for" },
      { text: 'Shared goals, with reminders on every phone', pro: true },
    ],
  },
  {
    name: 'Team',
    accent: '#6b63f2',
    points: [
      { text: 'Shifts and meetings, assigned to people' },
      { text: "See who's free and find a time that suits everyone", pro: true },
      { text: "Each person's progress through the week", pro: true },
    ],
  },
  {
    name: 'Club',
    accent: '#12a5a0',
    points: [
      { text: 'Regular sessions and one-off events' },
      { text: 'Going, maybe or not going, at a glance', pro: true },
      { text: 'Announcements that reach every member', pro: true },
    ],
  },
];

export const details: Feature[] = [
  { title: 'Reminders that fit', body: 'Before a plan starts, when it ends, or a week ahead. Quiet hours keep the nights silent.', color: 'peach' },
  { title: 'Morning briefing', body: 'What the day holds, over breakfast. In the evening, a check-in on how it went.', pro: true, color: 'lavender' },
  { title: 'Repeats, with exceptions', body: 'Daily, on weekdays, every other week or monthly, and change a single day without touching the rest.', color: 'aqua' },
  { title: 'Activities as building blocks', body: 'Sleep, work, gym: each with its own icon and colour, reused across your week.', color: 'sky' },
  { title: 'Themes and colours', body: 'Classic, Midnight, Paper, Forest or Rose, with any accent colour, in light and dark.', pro: true, color: 'rose' },
  { title: 'Private by design', body: 'No ads and no trackers. Delete your account in the app, and your data goes with it.', color: 'mint' },
];

export const plans = {
  free: [
    'Your day in blocks, with repeats and reminders',
    'Notes and checklists with sub-tasks',
    'Events from your iPhone calendars',
    'Three habits, with steps from Apple Health',
    'A focus timer with breaks',
    'One shared group of up to 3 people',
    "Widgets for what's on now and next",
  ],
  pro: [
    'Everything in Free',
    'Unlimited habits with reminders and streaks',
    'Day templates you lay onto any day',
    'Timers on the Lock Screen and in the Dynamic Island',
    'Fill free time, carry over unfinished plans, daily recaps',
    'Any number of groups, up to 8 people each',
    "Who's coming, announcements and team availability",
    'Family Sharing: up to five family members get Pro too',
    'Themes, any accent colour and an app icon in your colours',
    'Reviews and streak history',
  ],
  team: [
    'Everything in Pro',
    'Groups of up to 50 people each',
    'Made for teams, classes and clubs',
    'Everyone in your groups gets the group features',
  ],
  prices: {
    pro: {
      year: { amount: '999 Kč', per: 'a year', note: "That's 83 Kč a month." },
      month: { amount: '129 Kč', per: 'a month', note: 'Billed monthly. Cancel any time.' },
    },
    team: {
      year: { amount: '2 490 Kč', per: 'a year', note: "That's 208 Kč a month." },
      month: { amount: '299 Kč', per: 'a month', note: 'Billed monthly. Cancel any time.' },
    },
  },
};

export const faqs: { question: string; answer: string }[] = [
  {
    question: 'Is Syncday free?',
    answer:
      'Yes. Planning your day, notes, checklists, your iPhone calendars, three habits, the focus timer, widgets and one group of up to three people are free for good. Pro adds unlimited habits, day templates, Lock Screen timers, smarter planning and bigger groups.',
  },
  {
    question: 'Does everyone in my group need Pro?',
    answer:
      "No. The person who owns the group pays, and everyone in it gets the group's Pro features, like who's coming, announcements and team availability. With Family Sharing, up to five people in your Apple family get all of Pro too. Groups bigger than eight people need Team.",
  },
  {
    question: 'Is there a version for Android or the web?',
    answer: 'No. Syncday is made for iPhone, so it can live in your widgets, on the Lock Screen and in the Dynamic Island.',
  },
  {
    question: 'What happens to my data?',
    answer:
      "Your plans sync to your account, so they're there on any iPhone you sign in on. There are no ads and no tracking, and deleting your account in the app deletes your data. The privacy policy has the details.",
  },
];

export interface DayItem {
  title: string;
  icon: IconName;
  tint: string;
  range: string;
}

export interface DayPlan {
  now: { title: string; icon: IconName; tint: string; left: string; progress: number };
  next: DayItem;
  later: DayItem[];
}

/** The day the mock widgets show, the same one as the screenshots. */
export const day = {
  now: { title: 'Sprint planning', icon: 'people' as IconName, tint: '#8f86ff', left: '40 min left', progress: 0.34 },
  next: { title: 'Lunch', icon: 'fork', tint: '#30b07a', range: '12:30 – 13:15' } satisfies DayItem,
  later: [
    { title: 'Design review', icon: 'people', tint: '#8f86ff', range: '13:30 – 14:15' },
    { title: 'Release sync', icon: 'people', tint: '#8f86ff', range: '14:00 – 14:30' },
    { title: 'Gym', icon: 'walk', tint: '#f08a24', range: '18:00 – 19:15' },
    { title: 'Dinner', icon: 'fork', tint: '#30b07a', range: '19:00 – 19:45' },
  ] satisfies DayItem[],
  habits: [
    { name: 'Water', icon: 'drop' as IconName, tint: '#1d9bf0', progress: 0.25, amount: '500 ml of 2 L', streak: 11 },
    { name: 'Steps', icon: 'walk' as IconName, tint: '#30b07a', progress: 0.62, amount: '5,000 of 8,000 steps', streak: 11 },
    { name: 'Reading', icon: 'book' as IconName, tint: '#e08a1a', progress: 0.5, amount: '10 of 20 pages', streak: 14 },
  ],
};
