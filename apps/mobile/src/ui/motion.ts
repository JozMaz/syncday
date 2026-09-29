import { Easing, LinearTransition } from 'react-native-reanimated';

/**
 * One timing curve for the whole app. iOS motion is short and eased-out: the
 * change should feel already underway when you notice it.
 */
export const TIMING = {
  fast: { duration: 180, easing: Easing.out(Easing.quad) },
  base: { duration: 260, easing: Easing.out(Easing.cubic) },
  slow: { duration: 380, easing: Easing.out(Easing.cubic) },
} as const;

export const SPRING = {
  gentle: { damping: 18, stiffness: 160, mass: 0.9 },
  snappy: { damping: 22, stiffness: 260, mass: 0.8 },
} as const;

/** Distance a view travels when it fades in from below. */
export const RISE = 8;

/** Springy reflow when a list item appears, leaves or changes height. */
export const LAYOUT = LinearTransition.springify().damping(20).stiffness(180).mass(0.9);
