// What the awake and lost reels and their covers share: the night, a bedside
// clock, faces, a calendar page, the thoughts that keep you up, and how they
// pop in and shake.
import { el, clamp, outBack, noise } from '../story/lib.js';

export const NIGHT = 'radial-gradient(130% 90% at 50% 25%, #27314f, #0b0e19 60%, #05060b)';

export const THOUGHTS = [
  { emoji: '⚡', title: 'Electricity bill', x: 370, y: 930, r: -5 },
  { emoji: '🦷', title: 'Dentist', x: 770, y: 1080, r: 6 },
  { emoji: '🎂', title: "Mom's birthday", x: 340, y: 1440, r: 4 },
  { emoji: '📝', title: 'School form', x: 730, y: 1600, r: -4 },
];

export const WORRIES = ['Rent', 'Gym', 'Emails', 'Passport', 'Car service', 'Laundry', 'Vet', 'Taxes', 'Haircut', 'Call back', 'Groceries', 'Gift for Sam'];

export const thought = ({ emoji, title }) => el('div', 'thought', `<span class="em">${emoji}</span>${title}`);
export const worry = (text) => el('div', 'worry', text);
export const mood = (emoji) => el('div', 'mood', emoji);
export const alarm = (time) => el('div', 'alarm', time.replace(':', '<span class="colon">:</span>'));
export const calendar = (day, date) => el('div', 'calendar', `<div class="top">${day}</div><div class="date">${date}</div>`);
export const stamp = (text) => el('span', 'overdue', text);

/** Puts a node's centre at (x, y), turned `r` degrees and `s` times its size. */
export function place(node, x, y, r = 0, s = 1) {
  node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${r}deg) scale(${s})`;
}

/** Pops a placed node in at `at`, overshooting to `size`; returns how far in it is. */
export function popAt(node, t, at, x, y, r = 0, from = 0.4, size = 1) {
  const k = outBack((t - at) / 0.35, 2);
  node.style.opacity = clamp((t - at) / 0.06);
  place(node, x, y, r * k, size * (from + (1 - from) * k));
  return k;
}

/** A jitter of up to `amount` pixels that changes every frame. */
export const shakeAt = (t, seed, amount) => (noise(Math.floor(t * 60) + seed) - 0.5) * amount;

export const snoozing = () => ['z', 'z', 'Z'].map((z) => el('div', 'zzz', z));

/** The z's drifting `rise` pixels up and away from a sleeper at (x, y), `k` of them showing. */
export function snore(zs, t, x, y, k, rise = 240) {
  zs.forEach((z, i) => {
    const p = (t * 0.7 + i / zs.length) % 1;
    z.style.opacity = k * Math.sin(Math.PI * p);
    place(z, x + 50 * i + p * 70, y - p * rise, -12, 0.7 + p * 0.6);
  });
}
