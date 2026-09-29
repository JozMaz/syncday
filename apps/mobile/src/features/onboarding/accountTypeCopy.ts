import type { AccountType } from '@scheduler/core';
import type { TranslationKey } from '@/i18n';

export interface TypeFeature {
  symbol: string;
  text: TranslationKey;
  pro: boolean;
}

export interface TypeCopy {
  title: TranslationKey;
  tagline: TranslationKey;
  features: TypeFeature[];
  groupPlaceholder: TranslationKey | null;
}

export const TYPE_COPY: Record<AccountType, TypeCopy> = {
  personal: {
    title: 'accountType.personal',
    tagline: 'accountType.personalTagline',
    groupPlaceholder: null,
    features: [
      { symbol: 'sparkles', text: 'accountType.personal1', pro: false },
      { symbol: 'drop.fill', text: 'accountType.personal2', pro: true },
      { symbol: 'timer', text: 'accountType.personal3', pro: true },
    ],
  },
  family: {
    title: 'accountType.family',
    tagline: 'accountType.familyTagline',
    groupPlaceholder: 'accountType.familyPlaceholder',
    features: [
      { symbol: 'calendar', text: 'accountType.family1', pro: false },
      { symbol: 'drop.fill', text: 'accountType.family2', pro: true },
      { symbol: 'person.crop.circle.badge.checkmark', text: 'accountType.family3', pro: false },
    ],
  },
  business: {
    title: 'accountType.business',
    tagline: 'accountType.businessTagline',
    groupPlaceholder: 'accountType.businessPlaceholder',
    features: [
      { symbol: 'person.badge.clock.fill', text: 'accountType.business1', pro: false },
      { symbol: 'calendar.badge.clock', text: 'accountType.business2', pro: true },
      { symbol: 'chart.bar.fill', text: 'accountType.business3', pro: true },
    ],
  },
  group: {
    title: 'accountType.group',
    tagline: 'accountType.groupTagline',
    groupPlaceholder: 'accountType.groupPlaceholder',
    features: [
      { symbol: 'figure.run', text: 'accountType.group1', pro: false },
      { symbol: 'hand.raised.fill', text: 'accountType.group2', pro: true },
      { symbol: 'megaphone.fill', text: 'accountType.group3', pro: true },
    ],
  },
};
