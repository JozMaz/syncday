// The phone mockup. Its screen holds screenshots in their own 1170 x 2532 pixel
// space, so highlights, taps and sheets are placed in the screenshot's pixels.
import { el, css } from './lib.js';

export const SHOTS = '../../../apps/ios/scripts/store-screenshots/captures/';
export const SCREENS = 'out/screens/';
const SHEET_TOP = 141;

/**
 * `statusFill` paints the status bar's band in the screenshot's top colour, for
 * captures that still carry the device's own clock; captures taken with the
 * status bar hidden only need the glyphs drawn over their real top. `statusBar`
 * swaps in glyphs with another clock.
 */
export function makePhone({ w = 700, top = 560, x = 540, src, statusFill = true, statusBar }) {
  const node = css(el('figure', 'phone'), { top: `${top}px`, left: `${x - w / 2}px` });
  node.style.setProperty('--w', `${w}px`);
  const k = (w * 0.944) / 1170;
  const space = el('div', 'px');
  space.style.setProperty('--k', k);
  const base = el('img', 'shot');
  const status = el('div', 'status');
  if (statusBar) status.style.backgroundImage = `url(${statusBar})`;
  if (statusFill) base.addEventListener('load', () => { status.style.backgroundColor = topColour(base); });
  space.append(base);
  const screen = el('div', 'screen');
  screen.append(space, status);
  node.append(screen);
  const phone = {
    node, space, base, k, w,
    show(next) { if (base.getAttribute('src') !== next) base.src = next; },
    /** Where a screenshot pixel sits in the frame while the phone is untransformed. */
    at: (sx, sy) => [x - w / 2 + w * 0.028 + sx * k, top + w * 0.028 + sy * k],
  };
  if (src) phone.show(src);
  return phone;
}

function topColour(img) {
  const c = document.createElement('canvas');
  c.width = 1; c.height = 1;
  c.getContext('2d').drawImage(img, 585, 12, 1, 1, 0, 0, 1, 1);
  const [r, g, b] = c.getContext('2d').getImageData(0, 0, 1, 1).data;
  return `rgb(${r} ${g} ${b})`;
}

/** A yellow outline around a box of the screenshot. */
export function ring(phone, { x, y, w, h, r = 48 }, colour = '#ffd84d') {
  const m = css(el('div', 'ring'), { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, borderRadius: `${r}px`, opacity: 0 });
  m.style.setProperty('--c', colour);
  phone.space.append(m);
  return m;
}

/** A finger's touch, centred on a point of the screenshot. */
export function touch(phone, x, y) {
  const m = css(el('div', 'touch'), { left: `${x}px`, top: `${y}px`, opacity: 0 });
  phone.space.append(m);
  return m;
}

/** Shows a touch that lands at `at` and lifts over the next half second. */
export function press(m, t, at) {
  const p = (t - at) / 0.5;
  m.style.opacity = p < 0 || p > 1 ? 0 : p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
  m.style.transform = `scale(${p < 0.25 ? 0.7 + p * 0.8 : 0.9 + (p - 0.25) * 0.4})`;
}

/**
 * A sheet screenshot cut from its dimmed backdrop: everything above its top
 * edge and outside its rounded corners turns transparent, so it can slide up
 * over another screen as it does on the phone.
 */
export async function sheetCutout(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 1170; c.height = 2532;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, 1170, SHEET_TOP + 160);
  const px = data.data;
  const at = (x, y) => (y * 1170 + x) * 4;
  const backdrop = px[at(2, SHEET_TOP + 10)];
  const fill = [...px.slice(at(1150, SHEET_TOP + 150), at(1150, SHEET_TOP + 150) + 3)];
  const fade = (i) => {
    const a = (px[i] - backdrop) / (fill[0] - backdrop);
    if (a >= 0.98) return false;
    px.set(fill, i);
    px[i + 3] = Math.round(255 * Math.max(0, a));
    return true;
  };
  for (let y = 0; y < SHEET_TOP + 160; y++) {
    const row = y * 1170 * 4;
    if (y < SHEET_TOP) { for (let x = 0; x < 1170; x++) px[row + x * 4 + 3] = 0; continue; }
    for (let x = 0; x < 200 && fade(row + x * 4); x++);
    for (let x = 1169; x > 970 && fade(row + x * 4); x--);
  }
  ctx.putImageData(data, 0, 0);
  return c;
}
