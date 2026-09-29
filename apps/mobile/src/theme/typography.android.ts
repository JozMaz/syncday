import type { TextStyle } from 'react-native';
import type { TYPE as BASE } from './typography';

/** Roboto reads heavy above medium, so emphasis stops at 500 the way Android apps set it. */
export const TYPE = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '500' },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '500' },
  headline: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  mono: { fontSize: 13, lineHeight: 16, fontWeight: '500', fontVariant: ['tabular-nums'] },
} satisfies Record<keyof typeof BASE, TextStyle>;
