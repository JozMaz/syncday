import type { TextStyle } from 'react-native';

export const TYPE = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  mono: { fontSize: 13, lineHeight: 16, fontWeight: '600' },
} satisfies Record<string, TextStyle>;
