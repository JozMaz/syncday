import type { MockData } from '@/components/mocks/Mock';
import { biggerGroups, iPhoneOnly, privatePlans, whoPays } from './shared';
import type { Audience } from './types';

const group = 'Riverside Runners';
const tint = '#12a5a0';

const longRun: MockData = {
  kind: 'rsvp',
  title: 'Long run',
  when: 'Sat 14 Nov · 09:00',
  going: 17,
  maybe: 4,
  no: 2,
  faces: ['Emma Reed', 'Noah Bell', 'Priya Shah', 'Tom Walsh'],
};

export const clubs: Audience = {
  slug: 'clubs',
  name: 'Clubs',
  eyebrow: 'Syncday for clubs',
  title: "Who's coming on Saturday?",
  lead: 'Training, matches and meet-ups for sports clubs, choirs, bands and societies. Members answer with one tap, so you know who is turning up before you book the pitch.',
  who: 'For coaches, captains, organisers and their members.',
  summary: 'Training, matches and meet-ups, with answers in one tap.',
  seo: {
    title: 'Syncday for clubs: training, matches and who is coming, on iPhone',
    description:
      'Regular sessions, one-off events and one-tap answers for sports clubs, choirs and societies. Announcements reach every member, for up to 50 people in a group.',
  },
  theme: {
    accent: tint,
    wash: 'radial-gradient(80% 90% at 0% 0%, #cdf2e2 0%, transparent 62%), radial-gradient(80% 90% at 100% 100%, #c6eef8 0%, transparent 60%), linear-gradient(135deg, #effbf6, #effafc)',
    wallpaper:
      'radial-gradient(90% 55% at 28% 10%, rgb(64 214 178 / 0.5), transparent 62%), radial-gradient(80% 60% at 92% 70%, rgb(64 160 240 / 0.34), transparent 60%), linear-gradient(180deg, #0f3b4a 0%, #0b1f2c 55%, #06090e 100%)',
  },
  hero: {
    date: 'Saturday 14 November',
    time: '7:41',
    next: { icon: 'walk', title: 'Long run', range: '09:00 – 10:30' },
    push: { title: group, body: 'Coach Sam: The bridge is closed. We start at the boathouse.' },
    floating: longRun,
    teaser: longRun,
  },
  week: {
    eyebrow: 'An example',
    title: 'One long run, Monday to Sunday.',
    lead: "Riverside Runners has 23 members, two sessions a week and one coach doing all the organising. Here's how that week could go.",
    moments: [
      {
        when: 'Mon 09:00',
        color: 'aqua',
        title: 'Regular sessions stay regular.',
        body: 'Tuesday intervals and Saturday long runs repeat on their own. Move one session for a week and the rest of the season stays exactly where it was.',
        mock: {
          kind: 'plans',
          caption: 'RIVERSIDE RUNNERS · THIS WEEK',
          plans: [
            { title: 'Intervals', range: 'Tue 18:30', icon: 'timer', tint, tag: 'every Tuesday' },
            { title: 'Track session', range: 'Thu 19:00', icon: 'flag', tint: '#2f7de1', tag: 'moved, this week only' },
            { title: 'Long run', range: 'Sat 09:00', icon: 'walk', tint: '#e8871e', tag: 'every Saturday' },
          ],
        },
      },
      {
        when: 'Thu 19:20',
        color: 'lavender',
        title: 'Answers before you set off.',
        body: "Members tap Going, Maybe or Not going, on that week's run or next month's race. You see the numbers and the faces, and you know how many bibs to bring.",
        pro: true,
        mock: longRun,
      },
      {
        when: 'Fri 21:05',
        color: 'rose',
        title: 'The late news everyone needs.',
        body: 'The bridge is shut, so the start moves. An announcement reaches every phone in the club as a notification, and nobody ends up alone on the wrong side of the river.',
        pro: true,
        mock: { kind: 'announcement', text: 'The bridge is closed tomorrow. We start at the boathouse, same time.', from: 'Coach Sam', group },
      },
      {
        when: 'Sat 08:30',
        color: 'peach',
        title: 'The kit list comes with the plan.',
        body: 'The route, the pace groups and what to bring live on the event, so they are one tap away from the time and the place.',
        mock: {
          kind: 'checklist',
          title: 'Long run',
          when: 'Sat 14 Nov · 09:00 – 10:30',
          note: '14 km along the river. Pace groups: 5:00, 5:30 and 6:00.',
          items: [{ text: 'Bibs', done: true }, { text: 'First-aid kit', done: true }, { text: 'Water for the halfway stop' }],
        },
      },
      {
        when: 'Sun 19:00',
        color: 'mint',
        title: 'Keep going between sessions.',
        body: 'A shared goal, like twenty minutes of stretching, reminds each person on their own phone. Everyone logs their own amount, and the rings show how the group is doing.',
        pro: true,
        mock: {
          kind: 'goal',
          title: 'Stretching',
          target: '20 min a day',
          tint,
          people: [
            { name: 'Emma Reed', progress: 1 },
            { name: 'Noah Bell', progress: 0.75 },
            { name: 'Priya Shah', progress: 1 },
            { name: 'Tom Walsh', progress: 0.4 },
            { name: 'Sam Lee', progress: 0.6 },
          ],
        },
      },
    ],
  },
  roles: {
    title: 'One organiser, and help when you want it.',
    lead: 'A new Group has one person planning. Open it up to chosen people when the club grows, or to everyone if that suits you better.',
    people: [
      { badge: 'Owner', name: 'The coach or secretary', body: 'Starts the group, invites members and decides who can plan.' },
      { badge: 'Chosen people', name: 'Captains and helpers', body: "Add sessions and post announcements, so the organising doesn't rest on one person." },
      { badge: 'View only', name: 'Members', body: 'See every session, answer with one tap, get announcements and log shared goals.' },
    ],
    start: 'Choose Group when you start, name it after the club, and invite members with a link.',
  },
  ideas: {
    title: 'Beyond the long run.',
    items: [
      { title: 'Sports teams', body: 'Training and fixtures in one calendar, with a clear count before you pick the side.', pro: true, color: 'mint' },
      { title: 'Choirs and orchestras', body: 'Rehearsals, concerts and a note on each one saying which pieces to bring.', color: 'lavender' },
      { title: 'Bands', body: 'Practice nights and gigs, and who can actually make the Friday slot.', pro: true, color: 'rose' },
      { title: 'Scouts and youth groups', body: 'A group for the parents and leaders, with camps, lifts and packing lists on the event.', color: 'peach' },
      { title: 'Book clubs', body: "A repeating meet-up, a note on what to read, and one tap to say you're coming.", pro: true, color: 'sky' },
      { title: 'Volunteers', body: 'Stalls and shifts at the summer fair, each with a name on it.', color: 'aqua' },
    ],
  },
  faqs: [
    {
      question: 'Do members have to pay?',
      answer: 'No. Joining a group is free. Only the person who runs it subscribes, and everyone in the group gets its features.',
    },
    whoPays,
    biggerGroups,
    {
      question: 'Can we use it for a junior team?',
      answer: "Syncday isn't meant for children under 13, so for younger teams the group is for parents and coaches.",
    },
    iPhoneOnly,
    privatePlans,
  ],
};
