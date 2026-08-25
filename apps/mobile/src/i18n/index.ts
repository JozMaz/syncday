import { getLocales } from 'expo-localization';
import { en, type TranslationKey } from './en';

const CATALOGS = { en } as const;

type Locale = keyof typeof CATALOGS;

function resolveLocale(): Locale {
  const preferred = getLocales()[0]?.languageCode;
  return preferred && preferred in CATALOGS ? (preferred as Locale) : 'en';
}

const catalog = CATALOGS[resolveLocale()];

export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  const template = catalog[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export type { TranslationKey };
