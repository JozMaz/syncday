import type { MockData } from '@/components/mocks/Mock';
import { biggerGroups, iPhoneOnly, privatePlans, whoPays } from './shared';
import type { Audience } from './types';

const group = 'Class 7B parents';
const tint = '#e8871e';

const trip: MockData = {
  kind: 'rsvp',
  title: 'Science Museum trip',
  when: 'Thu 12 Nov · 08:15',
  going: 21,
  maybe: 3,
  no: 1,
  faces: ['Priya Shah', 'Tom Walsh', 'Emma Reed', 'Noah Bell'],
};

export const schools: Audience = {
  slug: 'schools',
  name: 'Schools',
  eyebrow: 'Syncday for schools',
  title: 'Everyone knows about Thursday.',
  lead: 'Trips, parent evenings, duty rotas and rehearsals in one shared calendar, on the phones of the people who need them. No paper slips, and no group chat to scroll back through.',
  who: 'For class teachers, staff rooms, parents and older students.',
  summary: 'Trips, parent evenings and duty rotas, shared with the people who need them.',
  seo: {
    title: 'Syncday for schools: trips, parent evenings and duty rotas on iPhone',
    description:
      'A shared calendar for class teachers, parents and staff rooms. Plan school trips, see who is coming and send late changes to everyone, for up to 50 people in a group.',
  },
  theme: {
    accent: tint,
    wash: 'radial-gradient(80% 90% at 0% 0%, #ffe2c9 0%, transparent 62%), radial-gradient(80% 90% at 100% 100%, #ffe9c7 0%, transparent 60%), linear-gradient(135deg, #fff6ee, #fff9f1)',
    wallpaper:
      'radial-gradient(90% 55% at 25% 12%, rgb(255 170 92 / 0.6), transparent 62%), radial-gradient(80% 60% at 90% 72%, rgb(236 92 120 / 0.38), transparent 60%), linear-gradient(180deg, #4a2a4f 0%, #231632 55%, #0c0912 100%)',
  },
  hero: {
    date: 'Thursday 12 November',
    time: '7:05',
    next: { icon: 'walk', title: 'Science Museum trip', range: '08:15 – 15:00' },
    push: { title: group, body: 'Ms Carter: The bus leaves at 08:15, not 08:30.' },
    floating: trip,
    teaser: { kind: 'announcement', text: 'The bus leaves at 08:15, not 08:30. Please be at the main gate by 08:00.', from: 'Ms Carter', group },
  },
  week: {
    eyebrow: 'An example',
    title: 'One school trip, Monday to Thursday.',
    lead: "Class 7B is off to the Science Museum. Here's how the week could go, with the parents and the staff room both on Syncday.",
    moments: [
      {
        when: 'Mon 15:40',
        color: 'peach',
        title: 'The trip goes in once.',
        body: 'Ms Carter adds the visit to the class group, with a proper brief and a checklist. Every parent gets a notification, and Thursday now sits in their day, next to everything else.',
        mock: {
          kind: 'checklist',
          title: 'Science Museum trip',
          when: 'Thu 12 Nov · 08:15 – 15:00',
          note: 'Bring a packed lunch, a waterproof coat and the worksheet. We meet at the main gate.',
          items: [{ text: 'Coach booked', done: true }, { text: 'Museum tickets', done: true }, { text: 'First-aid kit' }],
        },
      },
      {
        when: 'Tue 20:15',
        color: 'lavender',
        title: 'Answers come back on their own.',
        body: 'Parents tap Going, Maybe or Not going on the event. The count keeps itself, so there are no slips to collect and no reply-all to read on Wednesday morning.',
        pro: true,
        mock: trip,
      },
      {
        when: 'Wed 12:10',
        color: 'sky',
        title: 'Cover, settled in the staff room.',
        body: "The same teacher, in a second group. Thursday's lessons go into the staff calendar, each one assigned to the colleague taking it, and the parents never see any of it.",
        mock: {
          kind: 'plans',
          caption: 'STAFF ROOM · THURSDAY',
          plans: [
            { title: '8A Maths', range: '08:55 – 09:40', icon: 'calculator', tint: '#2f7de1', person: 'Mr Hale' },
            { title: '9C Maths test', range: '10:00 – 10:45', icon: 'pencil', tint: '#6b63f2', person: 'Mrs Okafor' },
            { title: 'Lunch duty', range: '12:15 – 12:45', icon: 'fork', tint: '#30b07a', person: 'Mr Hale' },
          ],
        },
      },
      {
        when: 'Thu 07:05',
        color: 'rose',
        title: 'A late change still reaches everyone.',
        body: 'The bus is leaving fifteen minutes early. One announcement goes to the whole group as a notification, and stays at the top of Today until it has been read.',
        pro: true,
        mock: { kind: 'announcement', text: 'The bus leaves at 08:15, not 08:30. Please be at the main gate by 08:00.', from: 'Ms Carter', group },
      },
      {
        when: 'Thu 13:20',
        color: 'mint',
        title: "Nobody has to ask when they're back.",
        body: "The trip stays on each parent's Home Screen and Lock Screen, with how long is left and what comes after, so pick-up plans can look after themselves.",
        mock: {
          kind: 'widget',
          plan: {
            now: { title: 'Science Museum trip', icon: 'walk', tint, left: '1 h 40 min left', progress: 0.75 },
            next: { title: 'Pick-up at the main gate', icon: 'people', tint: '#2f7de1', range: '15:00 – 15:15' },
            later: [],
          },
        },
      },
    ],
  },
  roles: {
    title: 'The calendar stays in the right hands.',
    lead: 'Who can add events is one setting for the whole group, so nobody has to think about it event by event.',
    people: [
      { badge: 'Owner', name: 'The class teacher', body: 'Starts the group, invites people and sets who can plan. In a Group, only the owner adds events until that changes.' },
      { badge: 'Chosen people', name: 'A class rep or assistant', body: 'Trusted to add events and post announcements, once the group is set to Chosen people.' },
      { badge: 'View only', name: 'Parents', body: 'See every plan, answer Going or Not going, and get the announcements. The calendar itself stays as it is.' },
    ],
    start: 'Choose Group when you start, name it after the class, and invite people with a link.',
  },
  ideas: {
    title: 'Beyond the school trip.',
    items: [
      { title: 'Parent evenings', body: 'One event for the whole class, with a clear picture of who can make it.', pro: true, color: 'lavender' },
      { title: 'Break duty', body: 'A repeating rota in the staff group, each slot assigned to a name, with single days changed as needed.', color: 'sky' },
      { title: 'Staff meetings', body: 'Pick the people and the length, and Find a time shows when they are all free.', pro: true, color: 'aqua' },
      { title: 'The school play', body: 'Rehearsals for the cast, with a note on each one saying what to learn and what to bring.', color: 'rose' },
      { title: 'Match days', body: 'Fixtures, lifts and kit lists for the school team, with late changes sent to everyone.', pro: true, color: 'mint' },
      { title: 'Exam season', body: 'Older students plan revision in blocks, then use the focus timer to keep to them.', color: 'peach' },
    ],
  },
  faqs: [
    {
      question: 'Can pupils use it?',
      answer:
        "Syncday isn't meant for children under 13, so with younger classes the group is for parents and staff. Students aged 13 and over can have their own accounts, which suits exam preparation, clubs and student councils.",
    },
    iPhoneOnly,
    {
      question: 'Does it replace our school information system?',
      answer:
        "No. Syncday keeps no grades, attendance or official records. It's for the plans around them: trips, meetings, rehearsals and who's doing what.",
    },
    whoPays,
    { ...privatePlans, question: 'What do other parents see of my day?' },
    biggerGroups,
  ],
};
