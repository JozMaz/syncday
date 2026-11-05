import type { Feature } from '@/components/FeatureGrid';
import type { Question } from '@/components/Accordion';
import type { IconName } from '@/components/Icon';
import type { MockData } from '@/components/mocks/Mock';
import type { BlockColor } from '@/components/TimeBlock';

export interface Moment {
  when: string;
  color: BlockColor;
  title: string;
  body: string;
  pro?: boolean;
  mock: MockData;
}

export interface Role {
  badge: 'Owner' | 'Chosen people' | 'View only';
  name: string;
  body: string;
}

/** Who a page speaks to, and the example its story follows. */
export interface Audience {
  slug: string;
  name: string;
  eyebrow: string;
  title: string;
  lead: string;
  who: string;
  summary: string;
  seo: { title: string; description: string };
  theme: { accent: string; wash: string; wallpaper: string };
  hero: {
    date: string;
    time: string;
    next: { icon: IconName; title: string; range: string };
    push: { title: string; body: string };
    floating: MockData;
    teaser: MockData;
  };
  week: { eyebrow: string; title: string; lead: string; moments: Moment[] };
  roles: { title: string; lead: string; people: Role[]; start: string };
  ideas: { title: string; items: Feature[] };
  faqs: Question[];
}
