import type { TextStyle } from 'react-native';

/**
 * Keeps the line box in proportion when a caller overrides only the size.
 * Without this a variant's own `lineHeight` stays behind: set a 34pt size on a
 * variant whose line box is 28pt and the glyphs are clipped, which inside a
 * circular avatar looks like the letters simply failed to draw.
 */
export function scaledLineHeight(
  base: Pick<TextStyle, 'fontSize' | 'lineHeight'>,
  overrideFontSize: number | undefined,
): number | undefined {
  const { fontSize, lineHeight } = base;
  if (overrideFontSize === undefined || fontSize === undefined || lineHeight === undefined) {
    return undefined;
  }
  if (overrideFontSize === fontSize) return undefined;

  return Math.round(overrideFontSize * (lineHeight / fontSize));
}

/** The `fontSize` a flattened style asks for, if it asks for one at all. */
export function overriddenFontSize(style: TextStyle | null | undefined): number | undefined {
  const size = style?.fontSize;
  return typeof size === 'number' ? size : undefined;
}
