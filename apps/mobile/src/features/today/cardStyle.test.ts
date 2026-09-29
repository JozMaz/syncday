import { describe, expect, it } from 'vitest';
import { cardStyle } from './cardStyle';

const ramp = {
  base: '#3366ff',
  onBase: '#ffffff',
  soft: '#eef2ff',
  border: '#ccd6ff',
  text: '#1a3399',
};

describe('cardStyle', () => {
  it('draws a plain card from the soft ramp', () => {
    const style = cardStyle(ramp, { priority: 'none', mark: null, isNow: false });
    expect(style).toMatchObject({ background: ramp.soft, glow: null, badge: null, opacity: 1 });
  });

  it('pushes a high-priority card forward', () => {
    const style = cardStyle(ramp, { priority: 'high', mark: null, isNow: false });
    expect(style.borderColor).toBe(ramp.base);
    expect(style.stripeWidth).toBeGreaterThan(4);
    expect(style.glow).toBe(ramp.base);
    expect(style.badge).toBe('flag.fill');
  });

  it('outlines the card that is happening now', () => {
    const style = cardStyle(ramp, { priority: 'none', mark: null, isNow: true });
    expect(style.borderColor).toBe(ramp.base);
    expect(style.glow).toBe(ramp.base);
  });

  it('lets a finished card step back, even an important one', () => {
    const done = cardStyle(ramp, { priority: 'high', mark: 'done', isNow: true });
    expect(done).toMatchObject({ struck: true, glow: null, badge: 'checkmark.circle.fill' });
    expect(done.opacity).toBeLessThan(1);

    const skipped = cardStyle(ramp, { priority: 'none', mark: 'skipped', isNow: false });
    expect(skipped.opacity).toBeLessThan(done.opacity);
  });
});
