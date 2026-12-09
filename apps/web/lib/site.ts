/** Who runs Syncday, how to reach them and how the site describes itself, said once. */
export const site = {
  url: 'https://getsyncday.com',
  name: 'Syncday',
  tagline: 'Day planner for iPhone',
  title: 'Syncday — Your day, in sync. Day planner for iPhone',
  description:
    'Plan your day in blocks of time and share it with your family, team or club. Habits, a Lock Screen focus timer and widgets, in one day planner for iPhone.',
  supportEmail: 'support@getsyncday.com',
  /** Apple sends each visitor on to their own country's store. */
  appStore: { id: '6819170599', url: 'https://apps.apple.com/app/syncday/id6819170599' },
  socials: [
    { name: 'TikTok', url: 'https://www.tiktok.com/@syncday.app' },
    { name: 'Instagram', url: 'https://www.instagram.com/getsyncday/' },
    { name: 'YouTube', url: 'https://www.youtube.com/@Syncday' },
  ],
  operator: {
    name: 'Jozue Mazur',
    registry: 'a sole trader registered in the Czech Trade Licensing Register',
    id: '23665271',
    address: 'Oldřichovice 184, 739 61 Třinec, Czech Republic',
  },
} as const;
