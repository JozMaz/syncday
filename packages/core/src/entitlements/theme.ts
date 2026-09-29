import type { ColorKey, Plan, ThemeId, UserSettings } from '../domain';
import { isPro } from './features';

type Scheme = 'light' | 'dark';

export const FREE_ACCENT: Record<Scheme, ColorKey> = { light: 'blue', dark: 'indigo' };

/**
 * The accent to draw with. A lapsed subscription keeps the stored choice, so
 * it comes back on renewal; until then the free default stands in.
 */
export function effectiveAccent(
  settings: Pick<UserSettings, 'accentLight' | 'accentDark'>,
  scheme: Scheme,
  plan: Plan,
): ColorKey {
  if (!isPro(plan)) return FREE_ACCENT[scheme];
  return scheme === 'dark' ? settings.accentDark : settings.accentLight;
}

export function isAccentLocked(color: ColorKey, scheme: Scheme, plan: Plan): boolean {
  return !isPro(plan) && color !== FREE_ACCENT[scheme];
}

/** Themes beyond the default are Pro; a lapsed plan falls back without losing the choice. */
export function effectiveThemeId(themeId: ThemeId, plan: Plan): ThemeId {
  return isPro(plan) ? themeId : 'default';
}
