// What the reels share: where the filmed screens are, a phone rising into view,
// the shake of a buzzing phone, Lock Screen notifications and chat bubbles.
import { el, clamp, inOut, outBack, outCubic, noise, backdrop } from '../story/lib.js';

export const SCREENS = 'out/screens/';
const SYMBOLS = '../story/symbols/';

/** The transform of a phone rising into its place from `from`, tilted back as it settles. */
export function rising(t, from) {
  const k = outBack((t - from) / 0.65, 1.2);
  return `perspective(2400px) translateY(${(1 - k) * 1300}px) rotateX(${(1 - outCubic((t - from) / 0.75)) * 24}deg)`;
}

/** How far a phone buzzing at the moments `at` is thrown at `t`, in pixels. */
export function buzzing(t, at, amount = 16) {
  const live = at.reduce((s, a) => Math.max(s, t >= a && t < a + 0.4 ? 1 - (t - a) / 0.4 : 0), 0);
  const tick = Math.floor(t * 60);
  return [(noise(tick) - 0.5) * 2 * amount * live, (noise(tick + 3) - 0.5) * amount * live];
}

export const person = (initials, colour) => `<div class="ic mono" style="background:${colour}">${initials}</div>`;
export const app = (symbol, colour) => `<div class="ic app" style="background:${colour}"><img src="${SYMBOLS}${symbol}.png"></div>`;
export const symbol = (name) => `<img src="${SYMBOLS}${name}.png">`;

const TINTS = {
  red: ['248 211 205', '237 178 170', '205 95 87'],
  blue: ['214 227 250', '178 201 241', '83 135 224'],
  green: ['207 237 216', '170 216 184', '62 155 92'],
  amber: ['245 224 185', '217 192 147', '175 127 41'],
  cyan: ['197 236 249', '160 206 221', '69 154 183'],
};

/** A block of the day as Syncday draws it: symbol, title and length in one of its tints. */
export function dayBlock(title, length, tint, icon) {
  const [fill, edge, accent] = TINTS[tint];
  const b = el('div', 'block', `<div class="sym">${symbol(icon)}</div><div class="tx"><div class="title">${title}</div><div class="sub">${length}</div></div><div class="done"></div>`);
  b.style.setProperty('--fill', `rgb(${fill})`);
  b.style.setProperty('--edge', `rgb(${edge})`);
  b.style.setProperty('--accent', `rgb(${accent})`);
  return b;
}

/** A Lock Screen notification. */
export function note(icon, who, msg, when = 'now') {
  return el('div', 'note', `${icon}<div class="tx"><div class="hd"><span class="who">${who}</span><span class="when">${when}</span></div><div class="msg">${msg}</div></div>`);
}

/** A message: yours on the right in blue, anyone else's on the left under their name and face. */
export function bubble(text, from) {
  if (!from) return el('div', 'bubble me', text);
  const [name, initials, colour] = from;
  return el('div', 'bubble them', `<span class="from">${name}</span><span class="face" style="background:${colour}">${initials}</span>${text}`);
}

/** Pops a node in at `at`, overshooting a little; returns how far in it is. */
export function popIn(node, t, at, base = '') {
  const k = outBack((t - at) / 0.35, 2);
  node.style.opacity = clamp((t - at) / 0.08);
  node.style.transform = `${base} scale(${0.5 + 0.5 * k})`;
  return k;
}

/**
 * A camera on a phone: puts the screenshot's point (`fx`, `fy`) at the frame's
 * (540, `y`), `scale` times its size. Needs the phone's transform origin at 0 0.
 */
export function aim(phone, fx, fy, scale, y) {
  const left = 540 - phone.w / 2;
  const top = parseFloat(phone.node.style.top);
  const lx = phone.w * 0.028 + fx * phone.k;
  const ly = phone.w * 0.028 + fy * phone.k;
  return `translate(${540 - left - lx * scale}px, ${y - top - ly * scale}px) scale(${scale})`;
}

/** A ring moving between boxes of the screenshot: `stops` are [time, box], in order. */
export function glide(m, t, stops, length = 0.35) {
  let box = stops[0][1];
  for (const [at, next] of stops.slice(1)) {
    const e = inOut((t - at) / length);
    box = Object.fromEntries(Object.keys(box).map((key) => [key, box[key] + ((next[key] ?? box[key]) - box[key]) * e]));
  }
  Object.assign(m.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, borderRadius: `${box.r}px` });
}

/**
 * The scene's own backdrop again, over a phone that has moved up into the
 * captions, fading out below them, so the words stay on a calm background.
 */
export function headroom(layer, gradient, from = 450, to = 640) {
  const top = el('div', 'layer headroom');
  top.style.setProperty('--from', `${from}px`);
  top.style.setProperty('--to', `${to}px`);
  backdrop(top, gradient);
  layer.append(top);
  return top;
}

/** A value that cuts between levels, easing over `length` seconds: `marks` are [time, value], in order. */
export function steps(t, marks, length = 0.1) {
  let value = marks[0][1];
  for (const [at, next] of marks.slice(1)) value += (next - value) * outCubic((t - at) / length);
  return value;
}

/** The story's status bar with its clock redrawn to `clock`, as a picture's address for makePhone. */
export async function statusBar(clock) {
  const img = new Image();
  img.src = '../story/statusbar.png';
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.clearRect(0, 0, 700, c.height);
  ctx.font = '600 100px -apple-system, system-ui';
  const tall = ctx.measureText('15:30').actualBoundingBoxAscent;
  ctx.font = `600 ${(100 * 42) / tall}px -apple-system, system-ui`;
  ctx.fillStyle = '#000';
  ctx.fillText(clock, 162, 110);
  return c.toDataURL();
}
