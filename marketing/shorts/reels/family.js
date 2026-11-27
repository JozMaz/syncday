// Family: Tom waits at the school gate because each parent thought the other
// had him. In Syncday the pickup says whose it is, and the whole family sees
// the same day.
import { el, css, clamp, outBack, outCubic, inCubic, span, pulse, noise, backdrop } from '../story/lib.js';
import { makePhone, ring, touch, press, sheetCutout } from '../story/phone.js';
import { endCard } from '../story/outro.js';
import { SCREENS, rising, buzzing, note, person, app, bubble, popIn, headroom } from './kit.js';

const STATUS = 'out/status-1520.png';
const CONTACT = 'linear-gradient(#a9afbc, #858b98)';
const NOTE_TOP = 1010;
const NOTE_SLOT = 156;

export const PARTS = [
  { scenes: ['hook', 'blame'], make: gate },
  { scenes: ['turn'], make: pickup, enter: { kind: 'iris', lead: 0.35, length: 0.55, from: 60 } },
  { scenes: ['same'], make: together, enter: { kind: 'push', length: 0.45 } },
  { scenes: ['end'], make: endCard('Your family, in sync.'), enter: { kind: 'iris', lead: 0, length: 0.6, from: 0 }, light: true },
];

/** 3:47 on the Lock Screen: Tom's messages and missed calls, then the two parents' texts. */
function gate(layer, { word, cue }) {
  backdrop(layer, 'radial-gradient(130% 90% at 50% 25%, #27314f, #0b0e19 60%, #05060b)', false);
  const red = el('div', 'vignette');
  const screen = el('div', 'layer');
  const lock = el('div', 'lock', '<div class="date">Friday 27 November</div><div class="time">15:47</div>');
  const wall = el('div', 'layer');
  screen.append(lock, wall);
  const chat = el('div', 'layer');
  layer.append(red, screen, chat);

  const notes = [
    [person('TM', CONTACT), 'Tom', 'Dad? Where are you?', 0.15],
    [app('app-phone', '#34c759'), 'Phone', 'Missed call · Tom', 1.2],
    [person('TM', CONTACT), 'Tom', 'Dad??', 2.2],
    [person('TM', CONTACT), 'Tom', 'Everyone else went home 😢', word('nobody') - 0.1],
  ].map(([icon, who, msg, at]) => {
    const n = note(icon, who, msg);
    wall.append(n);
    cue('ding', at, 0.75);
    cue('buzz', at, 0.45);
    return { n, at };
  });
  const arrivals = notes.map((n) => n.at);
  const lit = word('tom') - 0.1;

  const texts = [
    [bubble("Wait, didn't you get Tom??"), word('you') - 0.05, 1040],
    [bubble('I thought YOU had him!! 😳', ['Emma', 'EM', '#f2558a']), word('she', 1) - 0.1, 1250],
  ];
  texts.forEach(([b, at]) => { chat.append(b); cue('pop', at, 0.7); });
  const away = word('you') - 0.25;

  return (t) => {
    const [dx, dy] = buzzing(t, arrivals);
    const fade = span(t, away, 0.4);
    screen.style.transform = `translate(${dx}px, ${dy}px) scale(${1 + Math.min(t, 5.5) * 0.016})`;
    screen.style.opacity = 1 - fade * 0.7;
    screen.style.filter = fade > 0.01 ? `blur(${fade * 10}px)` : 'none';
    red.style.opacity = clamp(t / 4.5) * 0.7 + arrivals.reduce((s, a) => s + pulse(t, a, 0.5) * 0.25, 0);

    notes.forEach(({ n, at }, i) => {
      if (t < at) { n.style.display = 'none'; return; }
      const below = arrivals.reduce((s, b, j) => (j > i && t >= b ? s + outCubic((t - b) / 0.35) : s), 0);
      const k = outBack((t - at) / 0.4);
      const glow = i === notes.length - 1 ? clamp((t - lit) / 0.15) * (1 - fade) : 0;
      n.style.display = 'flex';
      n.style.opacity = clamp((t - at) / 0.12);
      n.style.transform = `translateY(${NOTE_TOP + below * NOTE_SLOT + (1 - k) * -50}px) scale(${(0.96 + 0.04 * k) * (1 + glow * 0.04)})`;
      n.style.boxShadow = glow > 0.02 ? `0 0 0 ${7 * glow}px rgb(255 216 77), 0 0 ${60 * glow}px rgb(255 216 77 / 0.6)` : '';
      n.style.zIndex = 10 - Math.round(below);
    });

    const shaken = pulse(t, word('did') + 0.05, 0.45);
    texts.forEach(([b, at, y], i) => {
      if (t < at) { b.style.opacity = 0; return; }
      popIn(b, t, at, `translate(${(noise(Math.floor(t * 40) + i) - 0.5) * 14 * shaken}px, ${y}px)`);
    });
  };
}

/** Today at 15:20: a tap on the pickup opens it, and it says it is yours. */
async function pickup(layer, { word, start, cue }) {
  const gradient = 'linear-gradient(165deg, #6d2bd0, #a64fe0 50%, #f08ccf)';
  backdrop(layer, gradient);
  const phone = makePhone({ statusFill: false, statusBar: STATUS, src: `${SCREENS}family-today-1550.png` });
  layer.append(phone.node);
  const top = headroom(layer, gradient);
  const finger = touch(phone, 560, 1440);
  const backing = css(el('div', 'sheet-backing'), { opacity: 0 });
  const sheet = await sheetCutout(`${SCREENS}family-pickup.png`);
  sheet.className = 'sheet';
  phone.space.append(backing, sheet);
  const name = ring(phone, { x: 68, y: 1076, w: 452, h: 106, r: 53 });
  phone.node.style.transformOrigin = `${phone.w / 2}px ${phone.w * 0.028 + 1129 * phone.k}px`;

  const from = start - 0.12;
  const tap = word('every') - 0.12;
  const up = tap + 0.12;
  const named = word('name') - 0.12;
  cue('whoosh', start - 0.45, 0.5);
  cue('tap', tap, 0.9);

  return (t) => {
    const close = span(t, word('has') - 0.25, 0.75);
    phone.node.style.transform = `${rising(t, from)} scale(${1 + 0.55 * close})`;
    top.style.opacity = close;
    press(finger, t, tap);
    const shown = outCubic((t - up) / 0.45);
    sheet.style.transform = `translateY(${(1 - shown) * 2532}px)`;
    backing.style.opacity = shown;
    name.style.opacity = span(t, named, 0.2);
    name.style.transform = `scale(${1 + pulse(t, named + 0.15, 0.5) * 0.04})`;
  };
}

const FAMILY = [
  ['AM', '#4f8ef7', 'Alex', 176, 120, 790],
  ['EM', '#f2558a', 'Emma', 264, 960, 730],
  ['TM', '#35c26b', 'Tom', 352, 120, 1110],
];

/** The family's page: everyone steps out of it, and they share today's plans. */
function together(layer, { word, cue }) {
  backdrop(layer, 'linear-gradient(165deg, #a03fd8, #de5aa8 55%, #ffa5b8)');
  const phone = makePhone({ statusFill: false, statusBar: STATUS, src: `${SCREENS}family-group.png` });
  layer.append(phone.node);
  const today = ring(phone, { x: 40, y: 1346, w: 1090, h: 434, r: 60 });
  const out = word('whole') - 0.15;
  const people = FAMILY.map(([initials, colour, label, chipX, x, y], i) => {
    const b = el('div', 'person', `${initials}<span>${label}</span>`);
    b.style.background = colour;
    layer.append(b);
    cue('pop', out + i * 0.1, 0.6);
    return { b, from: phone.at(chipX, 736), to: [x, y], at: out + i * 0.1 };
  });
  const same = word('same') - 0.12;

  return (t) => {
    people.forEach(({ b, from, to, at }, i) => {
      const go = outBack((t - at) / 0.55, 1.4);
      const bob = Math.sin((t - at) * 2.4 + i) * 6 * clamp((t - at) / 0.6);
      b.style.opacity = clamp((t - at) / 0.12);
      b.style.transform = `translate(${from[0] + (to[0] - from[0]) * go - 75}px, ${from[1] + (to[1] - from[1]) * go - 75 + bob}px) scale(${0.3 + 0.7 * Math.min(1, go)})`;
    });
    today.style.opacity = span(t, same, 0.2);
    today.style.transform = `scale(${1 + pulse(t, same + 0.1, 0.5) * 0.03})`;
    phone.node.style.transform = `scale(${1 - 0.02 * inCubic(clamp((t - same) / 3))})`;
  };
}
