// Club: the group chat floods past ninety messages and still nobody knows who
// is coming. In Syncday it is one tap, and everyone sees who's coming.
import { el, clamp, outBack, outCubic, span, pulse, backdrop } from '../story/lib.js';
import { makePhone, ring, touch, press } from '../story/phone.js';
import { endCard } from '../story/outro.js';
import { SCREENS, bubble, aim, glide, rising, headroom } from './kit.js';

const STATUS = 'out/status-2114.png';
const RUNNERS = {
  Oliver: ['OG', '#f0a92e'],
  Anna: ['AB', '#f2558a'],
  Finn: ['FW', '#3fa3e8'],
};
const LINES = [
  ['Oliver', 'Long run Sunday, 8am? 🏃'], ['Anna', 'maybe'], ['Finn', 'what time again?'], ['Oliver', '8!!'],
  [null, "I'm in, I think"], ['Anna', 'is it still on if it rains?'], ['Finn', "who's driving?"], ['Anna', 'wait, which Sunday'],
  ['Oliver', 'THIS Sunday 😅'], ['Finn', 'maybe 👀'], [null, 'can someone count?'], ['Anna', '👍'], ['Finn', 'I said maybe'],
  ['Oliver', 'so how many are we?'], ['Anna', '??'], ['Finn', 'lol'], [null, 'is Anna coming?'], ['Anna', 'depends'],
  ['Finn', 'same'], ['Oliver', 'guys'],
];
const BOTTOM = 1560;
const EARLY = 5;
const SLOT = { me: 132, them: 178 };

export const PARTS = [
  { scenes: ['hook'], make: flood },
  { scenes: ['tap', 'answers', 'everyone'], make: answer, enter: { kind: 'iris', lead: 0.35, length: 0.55, from: 60 } },
  { scenes: ['end'], make: endCard('Your club, in sync.'), enter: { kind: 'iris', lead: 0, length: 0.6, from: 0 }, light: true },
];

/** The chat: the unread count races to 93 while messages pour in, then the question nobody answers. */
function flood(layer, { word, end, cue }) {
  backdrop(layer, '#000', false);
  const head = el('div', 'chat-head', `<div class="back">‹<span class="count">1</span></div>
    <div class="faces">${Object.values(RUNNERS).map(([i, c]) => `<span style="background:${c}">${i}</span>`).join('')}</div>
    <div class="name">Riverside runners ›</div>`);
  const count = head.querySelector('.count');
  const stream = el('div', 'layer');
  layer.append(stream, el('div', 'chat-shade'), head);

  const asked = word('coming') - 0.25;
  const times = LINES.map((_, i) => (i < EARLY ? -1.8 + i * 0.35 : 0.15 + (asked - 0.45) * ((i - EARLY) / (LINES.length - EARLY)) ** 0.85));
  const typing = ['Anna', '<span class="dots"><i></i><i></i><i></i></span>', word('sunday') + 0.35];
  const messages = [...times.map((at, i) => [...LINES[i], at]), ['Oliver', "So who's coming Sunday? 🤷", asked], typing].map(([from, text, at]) => {
    const b = bubble(text, from && [from, ...RUNNERS[from]]);
    stream.append(b);
    if (at >= 0) cue('pop', at, from ? 0.3 : 0.4);
    return { b, at, slot: from ? SLOT.them : SLOT.me };
  });
  const counted = word('messages');
  for (let n = 0; n < 24; n++) cue('tick', 0.05 + (counted - 0.05) * (n / 24) ** 0.7, 0.35);
  const lit = word('sunday') - 0.1;
  cue('swell', end - 1.15, 0.5);

  const dots = [...messages.at(-1).b.querySelectorAll('i')];
  return (t) => {
    dots.forEach((d, i) => { d.style.opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 9 - i * 0.9)); });
    const since = messages.filter((m) => m.at > counted && t >= m.at).length;
    count.textContent = t < counted ? Math.max(1, Math.round(93 * clamp(t / counted) ** 0.7)) : 93 + since;
    count.style.transform = `scale(${1 + pulse(t, counted - 0.1, 0.5) * 0.25})`;
    messages.forEach(({ b, at }, i) => {
      if (t < at) { b.style.opacity = 0; return; }
      const above = messages.slice(i + 1).reduce((s, m) => (t >= m.at ? s + m.slot * outCubic((t - m.at) / 0.22) : s), 0);
      const k = outBack((t - at) / 0.3, 2);
      const y = BOTTOM - messages[i].slot + 40 - above;
      const glow = i === messages.length - 2 ? clamp((t - lit) / 0.15) : 0;
      b.style.display = y < 300 ? 'none' : 'block';
      b.style.opacity = clamp((t - at) / 0.06);
      b.style.transform = `translateY(${y + (1 - k) * 40}px) scale(${(0.7 + 0.3 * k) * (1 + glow * 0.04)})`;
      b.style.boxShadow = glow > 0.02 ? `0 0 0 ${7 * glow}px rgb(255 216 77), 0 0 ${60 * glow}px rgb(255 216 77 / 0.6)` : '';
    });
  };
}

const CHIPS = {
  going: { x: 96, y: 1588, w: 326, h: 140, r: 70 },
  maybe: { x: 422, y: 1588, w: 324, h: 140, r: 70 },
  not: { x: 748, y: 1588, w: 326, h: 140, r: 70 },
  row: { x: 92, y: 1736, w: 580, h: 112, r: 56 },
};
const PEOPLE = [
  ['AM', '#4f8ef7', 'Alex', 328, 118, 980],
  ['OG', '#f0a92e', 'Oliver', 422, 962, 940],
  ['AB', '#f2558a', 'Anna', 518, 118, 1300],
  ['FW', '#3fa3e8', 'Finn', 614, 962, 1260],
];

/** Long run: one tap on Going, the three answers, and everyone who is going. */
function answer(layer, { word, start, cue }) {
  const gradient = 'linear-gradient(165deg, #0b7f7b, #12a5a0 50%, #5fd6c4)';
  backdrop(layer, gradient);
  const phone = makePhone({ statusFill: false, statusBar: STATUS, src: `${SCREENS}club-before.png` });
  phone.node.style.transformOrigin = '0 0';
  layer.append(phone.node);
  const top = headroom(layer, gradient, 370, 480);
  const finger = touch(phone, 259, 1658);
  const m = ring(phone, CHIPS.going);

  const from = start - 0.12;
  const tap = word('tap') - 0.12;
  const going = word('going');
  const maybe = word('maybe') - 0.08;
  const not = word('not') - 0.08;
  const all = word('everyone') - 0.1;
  cue('whoosh', start - 0.45, 0.5);
  cue('tap', tap, 0.9);
  cue('ding', tap + 0.1, 0.35);
  const people = PEOPLE.map(([initials, colour, label, x, toX, toY], i) => {
    const b = el('div', 'person', `${initials}<span>${label}</span>`);
    b.style.background = colour;
    layer.append(b);
    cue('pop', all + 0.2 + i * 0.09, 0.55);
    return { b, x, to: [toX, toY], at: all + 0.2 + i * 0.09 };
  });

  return (t) => {
    const near = span(t, tap - 0.6, 0.6);
    const back = span(t, all - 0.1, 0.5);
    const natural = 560 + phone.w * 0.028 + 1658 * phone.k;
    const zoom = 1 + 0.25 * near - 0.33 * back;
    phone.node.style.transform = `${rising(t, from)} ${aim(phone, 585, 1658, zoom, natural + (1250 - natural) * near)}`;
    top.style.opacity = near * (1 - back);
    phone.show(`${SCREENS}${t < tap + 0.1 ? 'club-before' : 'club-after'}.png`);
    press(finger, t, tap);
    glide(m, t, [[0, CHIPS.going], [maybe, CHIPS.maybe], [not, CHIPS.not], [all, CHIPS.row]]);
    m.style.opacity = span(t, tap + 0.08, 0.15);
    m.style.transform = `scale(${1 + (pulse(t, tap + 0.1, 0.45) + pulse(t, going, 0.45)) * 0.05})`;
    people.forEach(({ b, x, to, at }) => {
      const origin = phoneAt(phone, x, 1792);
      const go = outBack((t - at) / 0.55, 1.4);
      b.style.opacity = clamp((t - at) / 0.12);
      b.style.transform = `translate(${origin[0] + (to[0] - origin[0]) * go - 75}px, ${origin[1] + (to[1] - origin[1]) * go - 75}px) scale(${0.3 + 0.7 * Math.min(1, go)})`;
    });
  };
}

/** Where a screenshot point is in the frame, with the phone's current transform. */
function phoneAt(phone, sx, sy) {
  const box = phone.space.getBoundingClientRect();
  const scale = box.width / 1170;
  return [box.left + sx * scale, box.top + sy * scale];
}
