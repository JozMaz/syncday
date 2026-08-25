import type { PreviewRect } from './EventPreviewContext';

export const MENU_WIDTH = 250;
export const MENU_ROW_HEIGHT = 44;
export const MENU_GAP = 10;
export const EDGE_MARGIN = 16;

export interface PreviewPlacement {
  menuTop: number;
  menuLeft: number;
  /** True when the menu sits above the card because there was no room below. */
  above: boolean;
}

/**
 * The card never moves: a long press should reveal actions, not rearrange the
 * screen. Only the menu chooses a side, flipping above the card when there is
 * no room beneath it.
 */
export function placePreview(
  rect: PreviewRect,
  actionCount: number,
  screen: { width: number; height: number },
  insets: { top: number; bottom: number },
): PreviewPlacement {
  const menuHeight = actionCount * MENU_ROW_HEIGHT;
  const belowTop = rect.y + rect.height + MENU_GAP;
  const fitsBelow = belowTop + menuHeight <= screen.height - insets.bottom - EDGE_MARGIN;

  const menuLeft = Math.min(
    Math.max(EDGE_MARGIN, rect.x),
    Math.max(EDGE_MARGIN, screen.width - MENU_WIDTH - EDGE_MARGIN),
  );

  if (fitsBelow) return { menuTop: belowTop, menuLeft, above: false };

  const aboveTop = rect.y - MENU_GAP - menuHeight;
  return {
    menuTop: Math.max(insets.top + EDGE_MARGIN, aboveTop),
    menuLeft,
    above: true,
  };
}
