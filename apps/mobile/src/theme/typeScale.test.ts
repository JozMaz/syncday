import { describe, expect, it } from 'vitest';
import { overriddenFontSize, scaledLineHeight } from './typeScale';

const title = { fontSize: 22, lineHeight: 28 };

describe('scaledLineHeight', () => {
  it('grows the line box with the size', () => {
    // 34pt in a 28pt box is what clipped the avatar initials.
    expect(scaledLineHeight(title, 34)).toBe(43);
  });

  it('shrinks it too', () => {
    expect(scaledLineHeight(title, 11)).toBe(14);
  });

  it('keeps the variant alone when the size is unchanged', () => {
    expect(scaledLineHeight(title, 22)).toBeUndefined();
  });

  it('keeps the variant alone when nothing overrides the size', () => {
    expect(scaledLineHeight(title, undefined)).toBeUndefined();
  });

  it('does nothing for a variant with no line height of its own', () => {
    expect(scaledLineHeight({ fontSize: 22 }, 34)).toBeUndefined();
  });

  it('holds the ratio', () => {
    const ratio = title.lineHeight / title.fontSize;
    for (const size of [9, 17, 34, 96]) {
      expect(scaledLineHeight(title, size)).toBe(Math.round(size * ratio));
    }
  });
});

describe('overriddenFontSize', () => {
  it('reads a number', () => {
    expect(overriddenFontSize({ fontSize: 19 })).toBe(19);
  });

  it('ignores anything that is not one', () => {
    expect(overriddenFontSize({})).toBeUndefined();
    expect(overriddenFontSize(null)).toBeUndefined();
    expect(overriddenFontSize(undefined)).toBeUndefined();
  });
});
