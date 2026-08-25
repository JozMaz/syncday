import { describe, expect, it } from 'vitest';
import { EDGE_MARGIN, MENU_GAP, MENU_ROW_HEIGHT, MENU_WIDTH, placePreview } from './previewLayout';

const SCREEN = { width: 393, height: 852 };
const INSETS = { top: 59, bottom: 34 };
const rect = (y: number, height = 80, x = 20) => ({ x, y, width: 353, height });

describe('placePreview', () => {
  it('puts the menu below a card with room beneath it', () => {
    const placement = placePreview(rect(200), 4, SCREEN, INSETS);
    expect(placement.above).toBe(false);
    expect(placement.menuTop).toBe(200 + 80 + MENU_GAP);
  });

  it('flips the menu above a card near the bottom', () => {
    const placement = placePreview(rect(700), 4, SCREEN, INSETS);
    expect(placement.above).toBe(true);
    expect(placement.menuTop + 4 * MENU_ROW_HEIGHT).toBeLessThanOrEqual(700 - MENU_GAP);
  });

  it('never reports a position that moves the card', () => {
    const placement = placePreview(rect(700), 4, SCREEN, INSETS);
    expect(placement).not.toHaveProperty('cardTop');
  });

  it('keeps a flipped menu clear of the status bar', () => {
    const placement = placePreview(rect(120), 6, SCREEN, { top: 59, bottom: 34 });
    expect(placement.menuTop).toBeGreaterThanOrEqual(59 + EDGE_MARGIN);
  });

  it('keeps the menu on screen at the left edge', () => {
    expect(placePreview(rect(200, 80, 0), 4, SCREEN, INSETS).menuLeft).toBeGreaterThanOrEqual(
      EDGE_MARGIN,
    );
  });

  it('keeps the menu on screen at the right edge', () => {
    const placement = placePreview(rect(200, 80, 380), 4, SCREEN, INSETS);
    expect(placement.menuLeft + MENU_WIDTH).toBeLessThanOrEqual(SCREEN.width - EDGE_MARGIN);
  });

  it('fits a shorter menu below where a longer one would not', () => {
    const tall = placePreview(rect(640), 5, SCREEN, INSETS);
    const short = placePreview(rect(640), 1, SCREEN, INSETS);
    expect(tall.above).toBe(true);
    expect(short.above).toBe(false);
  });
});
