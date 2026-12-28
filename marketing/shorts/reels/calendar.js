// What the lost reel and its cover share: a day of a calendar so full its
// events sit on top of each other, the red line of "now", and its events as chips.
import { el } from '../story/lib.js';

export const DUSK = 'radial-gradient(130% 90% at 50% 25%, #2c2747, #0e0c1a 60%, #060509)';

export const CARD = { x: 90, y: 640, w: 900, h: 1100 };
const FIRST = 150;
const ROW = 76;
const GUTTER = 150;
const AREA = 720;
const NOW = 14 + 5 / 60;

const COLOURS = {
  red: '#ff453a', orange: '#ff9f0a', yellow: '#ffd60a', green: '#30d158', teal: '#40c8e0',
  blue: '#0a84ff', purple: '#bf5af2', pink: '#ff375f', brown: '#ac8e68',
};

/** [title, start hour, hours, column, columns, colour, the word that names it]. */
export const MESS = [
  ['School run', 8, 0.75, 0, 2, 'orange'],
  ['Standup', 8.5, 0.5, 1, 2, 'blue'],
  ['Work meeting', 9, 1.5, 0, 2, 'purple', 'work'],
  ['Haircut', 9.25, 0.75, 1, 2, 'brown'],
  ['Dentist', 10.75, 1, 0, 3, 'red'],
  ['Lunch with Ana', 11.5, 1, 1, 3, 'yellow'],
  ['Client call', 11.25, 1.25, 2, 3, 'blue'],
  ['Gym', 12.75, 1, 0, 2, 'green', 'gym'],
  ['Pick up parcel', 13, 0.75, 1, 2, 'teal'],
  ["Kids' practice", 14, 1.5, 0, 2, 'orange', 'kids'],
  ['1:1 with Tom', 14, 1, 1, 2, 'purple'],
  ['Call mum', 15.5, 0.5, 0, 3, 'pink'],
  ['Team sync', 15.25, 1, 1, 3, 'blue'],
  ['Emails', 15.75, 0.75, 2, 3, 'yellow'],
  ['Groceries', 17, 1, 0, 2, 'green'],
  ['Piano lesson', 17.25, 1, 1, 2, 'purple'],
  ['Dinner with Sam', 18.75, 1.25, 0, 2, 'red', 'dinner'],
  ['Yoga', 19, 1, 1, 2, 'teal'],
];

/** Where "now" is on the card, from its top. */
export const NOW_Y = FIRST + (NOW - 8) * ROW;

/**
 * The full day: hours, every event in its column, a count of them and the red
 * now line with its time, hidden until shown. Events carry their box on the card.
 */
export function messyDay() {
  const card = el('div', 'mess', '<div class="head"><b>Tuesday</b>December 16</div>');
  const count = el('div', 'count', `${MESS.length} events`);
  card.append(count);
  for (let h = 8; h <= 20; h++) {
    const line = el('div', 'hour', `<span>${String(h).padStart(2, '0')}:00</span>`);
    line.style.top = `${FIRST + (h - 8) * ROW}px`;
    card.append(line);
  }
  const events = MESS.map(([title, start, hours, col, cols, colour, key]) => {
    const node = el('div', 'ev', title);
    const box = { x: GUTTER + (col * AREA) / cols + 3, y: FIRST + (start - 8) * ROW + 2, w: AREA / cols - 6, h: hours * ROW - 4 };
    Object.assign(node.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    node.style.setProperty('--c', COLOURS[colour]);
    card.append(node);
    return { node, box, key };
  });
  const now = el('div', 'nowline', '<i></i>');
  now.style.top = `${NOW_Y}px`;
  const time = el('div', 'nowtime', '14:05');
  time.style.top = `${NOW_Y}px`;
  card.append(now, time);
  return { card, count, events, now, time };
}

/** An event as a loose chip: its colour as a dot, then its title. */
export function chip(i) {
  const [title, , , , , colour] = MESS[i];
  const node = el('div', 'chip', `<i></i>${title}`);
  node.style.setProperty('--c', COLOURS[colour]);
  return node;
}
