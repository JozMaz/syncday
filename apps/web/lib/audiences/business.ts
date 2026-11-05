import type { MockData } from '@/components/mocks/Mock';
import { biggerGroups, iPhoneOnly, privatePlans, whoPays } from './shared';
import type { Audience } from './types';

const group = 'Brightline Bakery';
const tint = '#6b63f2';

const availability: MockData = {
  kind: 'availability',
  tint,
  members: [
    { name: 'Ana', busy: [{ from: 8, to: 10.5 }, { from: 11.5, to: 14 }] },
    { name: 'Ben', busy: [{ from: 8, to: 10 }, { from: 15, to: 17, own: true }] },
    { name: 'Lena', busy: [{ from: 12, to: 18 }] },
  ],
  free: { from: 10.5, to: 11.5, label: '10:30 – 11:00' },
};

export const business: Audience = {
  slug: 'business',
  name: 'Businesses',
  eyebrow: 'Syncday for business',
  title: "Who's on at seven?",
  lead: "Shifts, meetings and who's free when, for cafés, studios, workshops and small teams. Everyone sees their own week, and you stop answering the same question three times a day.",
  who: 'For owners, shift leads and teams of up to 50.',
  summary: "Shifts, meetings and who's free when, for small teams.",
  seo: {
    title: 'Syncday for business: shifts, meetings and team availability on iPhone',
    description:
      'Assign shifts to people, see who is free, find a time that suits everyone and send one announcement to the whole team. One subscription for groups of up to 50.',
  },
  theme: {
    accent: tint,
    wash: 'radial-gradient(80% 90% at 0% 0%, #dcd8ff 0%, transparent 62%), radial-gradient(80% 90% at 100% 100%, #d4e6ff 0%, transparent 60%), linear-gradient(135deg, #f4f2ff, #f2f6ff)',
    wallpaper:
      'radial-gradient(90% 55% at 28% 10%, rgb(132 120 255 / 0.62), transparent 62%), radial-gradient(80% 60% at 92% 70%, rgb(80 150 255 / 0.36), transparent 60%), linear-gradient(180deg, #211f58 0%, #12122f 55%, #07070e 100%)',
  },
  hero: {
    date: 'Tuesday 10 November',
    time: '6:12',
    next: { icon: 'sunrise', title: 'Opening shift', range: '06:30 – 14:00' },
    push: { title: group, body: 'Ana Silva: Flour delivery moves to Thursday.' },
    floating: availability,
    teaser: availability,
  },
  week: {
    eyebrow: 'An example',
    title: 'One Tuesday, first shift to last.',
    lead: "Brightline Bakery has fourteen people, two counters and an early start. Here's how a working day could look.",
    moments: [
      {
        when: '05:50',
        color: 'peach',
        title: 'Everyone can see their shift.',
        body: "Shifts are plans with a name on them. They repeat week after week, and when two people swap, you change that one day and leave the rest alone.",
        mock: {
          kind: 'plans',
          caption: 'BRIGHTLINE BAKERY · TODAY',
          plans: [
            { title: 'Opening shift', range: '06:30 – 14:00', icon: 'sunrise', tint: '#e8871e', person: 'Sam Reed' },
            { title: 'Counter', range: '08:00 – 16:00', icon: 'cup', tint, person: 'Mia Chen' },
            { title: 'Closing shift', range: '13:30 – 20:00', icon: 'moon', tint: '#12a5a0', person: 'Tom Walsh' },
          ],
        },
      },
      {
        when: '09:40',
        color: 'lavender',
        title: 'A time that suits everyone.',
        body: "The supplier wants half an hour with three of you. Pick the people and Find a time shows when they're all free, inside your working hours. Tap a time and it's planned. Private plans only ever appear as grey, and only if that person chooses to share them.",
        pro: true,
        mock: availability,
      },
      {
        when: '11:15',
        color: 'rose',
        title: "News that doesn't sink in a chat.",
        body: "One announcement, to the whole team, as a notification. It stays at the top of Today until it has been read, so the people on tomorrow's shift see it too.",
        pro: true,
        mock: { kind: 'announcement', text: 'Flour delivery moves to Thursday. Please go easy on the rye until then.', from: 'Ana Silva', group },
      },
      {
        when: '13:50',
        color: 'aqua',
        title: 'Handovers with nothing missing.',
        body: 'The shift lead keeps a brief and a checklist on the plan itself, so the afternoon opens it and finds what is done, what is left and what is on order.',
        mock: {
          kind: 'checklist',
          title: 'Afternoon handover',
          when: 'Today · 14:00 – 14:15',
          note: "Oven 2 is running hot. Friday's wedding order is in the walk-in, top shelf.",
          items: [{ text: 'Morning bake done', done: true }, { text: 'Till counted', done: true }, { text: 'Order flour for next week' }],
        },
      },
      {
        when: '18:00',
        color: 'mint',
        title: 'The week, at a glance.',
        body: 'Owners and the people they choose can see how much of what the group planned each person got through. It sits in Insights, as a simple count per person.',
        pro: true,
        mock: {
          kind: 'progress',
          group,
          tint,
          people: [
            { name: 'Sam Reed', done: 11, planned: 12 },
            { name: 'Mia Chen', done: 9, planned: 10 },
            { name: 'Tom Walsh', done: 7, planned: 10 },
          ],
        },
      },
    ],
  },
  roles: {
    title: 'Plenty of people can look. A few can plan.',
    lead: 'A Business group starts with the owner and chosen people planning, and everyone else seeing what they need.',
    people: [
      { badge: 'Owner', name: 'You', body: 'Runs the group, keeps its working hours, invites people and decides who can plan.' },
      { badge: 'Chosen people', name: 'Shift leads', body: "Add and change shifts, post announcements and see the team's progress." },
      { badge: 'View only', name: 'The team', body: "See the whole rota, mark their own work done, and share when they're busy if they want to." },
    ],
    start: 'Choose Business when you start, name it after the company, and invite the team with a link.',
  },
  ideas: {
    title: 'Beyond the rota.',
    items: [
      { title: 'Cafés and restaurants', body: "Opening, closing and prep shifts by name, with the day's specials in an announcement.", pro: true, color: 'peach' },
      { title: 'Studios and agencies', body: "Client calls and reviews beside everyone's own focus time, with clashes shown before they happen.", color: 'lavender' },
      { title: 'Workshops and trades', body: "The day's jobs assigned to people, each with a note on the address and a checklist for the visit.", color: 'sky' },
      { title: 'Salons', body: "Who's in on which day, who's covering, and what changes for Saturday.", color: 'rose' },
      { title: 'Shops', body: 'Deliveries, stocktakes and Saturday cover, repeating on their own.', color: 'aqua' },
      { title: 'Day templates', body: 'Save a good Monday and lay it onto any other day, instead of building the rota again.', pro: true, color: 'mint' },
    ],
  },
  faqs: [
    { ...privatePlans, question: 'What can the team see of my own plans?' },
    whoPays,
    {
      question: 'What happens if the owner leaves?',
      answer:
        "A group stays with the account that started it, and owners can't leave their own group. So start it from an account that will stay with the business, rather than from one person's.",
    },
    {
      question: 'Does it do payroll or timesheets?',
      answer: 'No. Syncday plans the day. It keeps no record of hours, pay or holiday allowance, so those stay wherever they are now.',
    },
    iPhoneOnly,
    biggerGroups,
  ],
};
