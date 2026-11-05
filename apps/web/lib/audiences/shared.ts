import type { Question } from '@/components/Accordion';

export const iPhoneOnly: Question = {
  question: 'Does everyone need an iPhone?',
  answer:
    "Yes. Syncday is made for iPhone, so everyone who joins the group needs one. If some people don't have one, keep your usual channel running alongside it.",
};

export const whoPays: Question = {
  question: 'Who pays, and how?',
  answer:
    'The person who owns the group subscribes in the App Store, so billing and receipts come from Apple. Everyone else joins free and gets the group features, with no per-person fee.',
};

export const privatePlans: Question = {
  question: 'What can the group see of my own plans?',
  answer:
    'Nothing by default. If you turn on Share when I am busy, the group sees a grey bar for those times, never what they are.',
};

export const biggerGroups: Question = {
  question: 'What if we have more than 50 people?',
  answer:
    'Each group holds up to 50, and Team lets you run as many groups as you like, so you can keep one per class, team or site. One person can belong to several.',
};
