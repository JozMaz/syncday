// Later: at 11 PM one of five plans is done and three hours went to scrolling.
// The list never said when to do anything, so all of it became "later".
// Syncday gives every plan its own time and says when to start.
import { el, clamp, lerp, inOut, outBack, outCubic, span, pulse, noise, backdrop } from '../story/lib.js';
import { makePhone } from '../story/phone.js';
import { endCard } from '../story/outro.js';
import { rising, buzzing, note, symbol, steps, statusBar } from './kit.js';

export const PARTS = [
  { scenes: ['hook', 'lazy'], make: night },
  { scenes: ['missing', 'later'], make: missing, enter: { kind: 'iris', lead: 0.1, length: 0.35, from: 40 }, light: true },
  { scenes: ['answer'], make: answer, enter: { kind: 'iris', lead: 0.1, length: 0.4, from: 40 } },
  { scenes: ['end'], make: endCard('Your day, in sync.'), enter: { kind: 'iris', lead: 0, length: 0.5, from: 0 }, light: true },
];

const PLANS = ['Gym', 'Finish slides', 'Call mum', 'Groceries', 'Reply to Anna'];
const DONE = 2;
const OPEN = [0, 1, 3, 4];
const HEAD = 116;
const ROW = 124;
const RED = [255, 69, 58];
const INK = [28, 28, 30];

/** The day's list: five plans, none with a time, `slots` showing the empty place for one. */
export function todo(slots = false) {
  const card = el('div', 'todo', '<div class="day">Today</div>');
  const rows = PLANS.map((title, i) => {
    const row = el('div', 'row', `<span class="tick">${symbol('check')}</span><span class="label">${title}</span>${slots ? '<span class="slot">--:--</span>' : ''}`);
    row.style.top = `${HEAD + i * ROW}px`;
    card.append(row);
    return row;
  });
  return { card, rows, day: card.firstChild };
}

/** Marks a row done, `k` of the way: the tick fills green and shows its check. */
export function tick(row, k) {
  const box = row.querySelector('.tick');
  box.style.background = `rgb(52 199 89 / ${k})`;
  box.style.borderColor = k > 0.5 ? '#34c759' : '';
  box.firstChild.style.opacity = k;
  box.style.transform = `scale(${1 + pulse(k, 0, 1) * 0.25})`;
}

const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(' ')})`;

const FEED = [
  ['🍕', '#ff9f43', '#ee5253'], ['🐶', '#48dbfb', '#0abde3'], ['😂', '#feca57', '#ff9ff3'], ['🏖️', '#54a0ff', '#00d2d3'],
  ['⚽', '#1dd1a1', '#10ac84'], ['🎮', '#a29bfe', '#5f27cd'], ['🍔', '#ff6b6b', '#feca57'], ['🐱', '#c8d6e5', '#8395a7'],
  ['🎧', '#ff9ff3', '#f368e0'], ['🚗', '#2e86de', '#54a0ff'],
];

/** An endless feed of nothing in particular, in the phone's screenshot pixels. */
function feed() {
  const list = el('div', 'feed');
  for (const [emoji, a, b] of [...FEED, ...FEED]) {
    list.append(el('div', 'post', `<div class="who"><i style="background:${b}"></i><b></b></div>
      <div class="pic" style="background:linear-gradient(135deg, ${a}, ${b})">${emoji}</div>
      <div class="acts"><i></i><i></i><i></i></div><div class="lines"><b></b><b></b></div>`));
  }
  return list;
}

/** Where the open plans sit while they shuffle: each line a new order of the rows 0, 1, 3 and 4. */
const ORDERS = [[0, 1, 3, 4], [3, 0, 4, 1], [1, 4, 0, 3], [4, 3, 1, 0], [0, 4, 3, 1], [3, 1, 4, 0]];

/**
 * 11 PM: the clock races to it, five plans pop in, one is ticked and four go
 * red; then question marks and a shuffle, and the phone's feed takes over
 * while the screen time counts to three hours.
 */
async function night(layer, { word, cue }) {
  backdrop(layer, 'radial-gradient(130% 90% at 50% 25%, #27314f, #0b0e19 60%, #05060b)', false);
  const red = el('div', 'vignette');
  const cam = el('div', 'layer');
  const clock = el('div', 'bigclock', '08:00');
  const { card, rows } = todo();
  const marks = OPEN.map((i) => {
    const m = el('span', 'huh', '?');
    rows[i].append(m);
    return m;
  });
  cam.append(clock, card);
  const phone = makePhone({ statusFill: false, statusBar: await statusBar('23:04') });
  const list = feed();
  phone.space.append(list);
  const time = el('div', 'screentime', '<small>Screen Time</small><span>0h 00m</span>');
  const count = time.lastChild;
  layer.append(red, cam, phone.node, time);
  const blur = document.getElementById('vblurDev');

  const land = word('pm') + 0.02;
  const shown = word('planned') - 0.2;
  const listed = word('five') - 0.12;
  const done = word('did') - 0.05;
  const failed = word('one') - 0.05;
  const calm = word("you're") - 0.1;
  const unsure = word('never') - 0.05;
  const shuffle = word("what's") - 0.1;
  const rise = word('so') - 0.3;
  const counting = word('for') - 0.05;
  const counted = word('hours') + 0.05;

  for (let i = 0; i < 12; i++) cue('tick', (land * i) / 12, 0.3);
  cue('impact', land, 0.5);
  cue('whoosh', shown - 0.15, 0.35);
  PLANS.forEach((_, i) => cue('pop', listed + i * 0.07, 0.35));
  cue('tap', done, 0.6);
  cue('ding', done + 0.03, 0.35);
  cue('impact', failed, 0.55);
  cue('buzz', failed, 0.3);
  OPEN.forEach((_, j) => cue('pop', unsure + j * 0.07, 0.4));
  const swaps = ORDERS.slice(1).map((_, k) => shuffle + k * 0.2);
  swaps.forEach((at) => cue('tick', at, 0.3));
  cue('whoosh', rise - 0.1, 0.6);
  for (let i = 0; i < 10; i++) cue('tick', lerp(counting, counted, i / 10), 0.3);
  cue('impact', counted, 0.55);
  cue('buzz', counted, 0.35);

  return (t) => {
    const minutes = Math.round(480 + 900 * clamp(t / land) ** 0.8);
    clock.textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    const late = t >= land;
    const hit = pulse(t, land, 0.35);
    clock.style.color = late ? '#ff453a' : '#fff';
    clock.style.textShadow = late ? `0 0 ${30 + hit * 60}px rgb(255 69 58 / 0.7)` : 'none';
    clock.style.opacity = 1 - span(t, calm, 0.3);
    clock.style.transform = `translateY(${-90 * span(t, calm, 0.4)}px) scale(${1 + hit * 0.16})`;

    const pop = outBack((t - shown) / 0.4);
    const shake = t >= failed ? Math.max(0, 1 - (t - failed) / 0.45) : 0;
    const tickN = Math.floor(t * 60);
    card.style.opacity = clamp((t - shown) / 0.1);
    card.style.transform = `translate(${(noise(tickN) - 0.5) * 30 * shake}px, ${860 - 220 * span(t, calm, 0.45) + (1 - pop) * 260}px) scale(${0.85 + 0.15 * pop}) rotate(${(noise(tickN + 4) - 0.5) * 3 * shake}deg)`;

    const wrong = span(t, failed, 0.1) * (1 - span(t, calm, 0.4));
    red.style.opacity = wrong * 0.8 + pulse(t, failed, 0.5) * 0.3;
    const order = ORDERS[swaps.filter((at) => t >= at).length];
    const before = ORDERS[Math.max(0, swaps.filter((at) => t >= at).length - 1)];
    const last = swaps.filter((at) => t >= at).at(-1) ?? 0;
    rows.forEach((row, i) => {
      const k = outBack((t - listed - i * 0.07) / 0.3);
      const j = OPEN.indexOf(i);
      let slot = i;
      if (j >= 0) slot = lerp(before[j], order[j], inOut((t - last) / 0.16));
      row.style.opacity = clamp((t - listed - i * 0.07) / 0.08);
      row.style.top = `${HEAD + slot * ROW}px`;
      row.style.transform = `translateX(${(1 - k) * -70}px)`;
      if (i === DONE) return tick(row, span(t, done, 0.15));
      const r = wrong * (t >= failed + j * 0.04 ? 1 : 0);
      row.querySelector('.label').style.color = mix(INK, RED, r);
      row.querySelector('.tick').style.borderColor = r > 0.01 ? mix([199, 199, 204], RED, r) : '';
      const q = outBack((t - unsure - j * 0.07) / 0.35, 2);
      marks[j].style.opacity = clamp((t - unsure - j * 0.07) / 0.06);
      marks[j].style.transform = `scale(${q}) rotate(${Math.sin(t * 9 + j) * 12}deg)`;
    });

    const zoom = steps(t, [[0, 1], [word('you', 1) - 0.06, 1.1], [calm, 1], [unsure, 1.07], [rise, 1]]);
    const away = span(t, rise, 0.4);
    cam.style.transformOrigin = '540px 1150px';
    cam.style.transform = `scale(${zoom * (1 - away * 0.08)})`;
    cam.style.filter = away > 0.01 ? `blur(${away * 8}px) brightness(${1 - away * 0.45})` : 'none';

    const [dx, dy] = buzzing(t, [counted], 22);
    phone.node.style.display = t < rise ? 'none' : 'block';
    phone.node.style.transform = `translate(${dx}px, ${dy}px) ${rising(t, rise)}`;
    const scroll = (at) => 2300 * Math.max(0, at - rise - 0.05) ** 1.5;
    const speed = (scroll(t + 1 / 60) - scroll(t - 1 / 60)) * 30;
    list.style.transform = `translateY(${-scroll(t)}px)`;
    list.style.filter = speed > 300 ? 'url(#vblur)' : 'none';
    blur.setAttribute('stdDeviation', `0 ${Math.min(40, speed * 0.01)}`);

    const n = Math.round(187 * outCubic(clamp((t - counting) / (counted - counting))));
    count.textContent = `${Math.floor(n / 60)}h ${String(n % 60).padStart(2, '0')}m`;
    count.style.color = t >= counted ? '#ff3b30' : '';
    const up = outBack((t - counting + 0.1) / 0.35);
    time.style.opacity = clamp((t - counting + 0.1) / 0.08);
    time.style.transform = `translate(${540 - time.offsetWidth / 2 + dx}px, ${395 + (1 - up) * 60}px) scale(${(0.7 + 0.3 * up) * (1 + pulse(t, counted, 0.35) * 0.14)})`;
  };
}

const DAYS = ['Today', 'Tomorrow', 'Wednesday', 'Thursday', 'Friday', 'Next week', 'Next month', 'Someday'];

/**
 * Yellow: the same list, and an empty slot for a time beside every plan. Then
 * LATER is stamped on the four left, and the days run on to "Someday".
 */
function missing(layer, { word, start, cue }) {
  backdrop(layer, 'linear-gradient(165deg, #ffe680, #ffd84d 55%, #ffc53d)');
  const cam = el('div', 'layer');
  const { card, rows, day } = todo(true);
  tick(rows[DONE], 1);
  const slots = rows.map((row) => row.querySelector('.slot'));
  const stamps = OPEN.map((i) => {
    const s = el('span', 'stamp', 'LATER');
    rows[i].append(s);
    return s;
  });
  cam.append(card);
  layer.append(cam);

  const open = start - 0.1;
  const blank = word('missing') - 0.05;
  const one = word('one') - 0.05;
  const time = word('time') - 0.08;
  const without = word('without') - 0.08;
  const stamped = word('later') - 0.05;
  const flip = word('later', 1) - 0.05;
  const lands = word('comes') - 0.02;
  const sink = word('never') - 0.05;
  const step = (lands - flip) / (DAYS.length - 1);

  cue('whoosh', open - 0.15, 0.4);
  cue('impact', open + 0.05, 0.45);
  slots.forEach((_, i) => cue('tick', blank + i * 0.06, 0.45));
  cue('pop', time, 0.6);
  cue('impact', stamped, 0.35);
  OPEN.forEach((_, j) => cue('tap', stamped + j * 0.09, 0.8));
  DAYS.slice(1).forEach((_, i) => cue('tick', flip + i * step, 0.35));
  cue('impact', lands, 0.4);

  return (t) => {
    const settle = 1 + 0.14 * (1 - outCubic((t - open) / 0.45));
    const zoom = steps(t, [[0, 1], [one, 1.06], [time, 1.13], [without, 1], [stamped, 1.04], [flip, 1]]);
    const hits = OPEN.reduce((s, _, j) => s + pulse(t, stamped + j * 0.09 + 0.1, 0.25), 0);
    const tickN = Math.floor(t * 60);
    cam.style.transformOrigin = '540px 1020px';
    cam.style.transform = `translate(${(noise(tickN) - 0.5) * 16 * hits}px, ${(noise(tickN + 2) - 0.5) * 16 * hits}px) scale(${settle * zoom})`;

    const down = span(t, sink, 0.9);
    card.style.transform = `translateY(${640 + down * 50}px) rotate(${down * 2.5}deg)`;
    card.style.filter = down > 0.01 ? `grayscale(${down * 0.6})` : 'none';

    const glow = span(t, time, 0.15) * (1 - span(t, stamped, 0.2));
    slots.forEach((s, i) => {
      const k = outBack((t - blank - i * 0.06) / 0.3, 2);
      s.style.opacity = clamp((t - blank - i * 0.06) / 0.06);
      s.style.transform = `scale(${k * (1 + pulse(t, one + 0.05, 0.35) * 0.12 + pulse(t, time + 0.05, 0.4) * 0.15)})`;
      s.style.borderColor = glow > 0.01 ? mix([174, 174, 178], [10, 114, 240], glow) : '';
      s.style.color = s.style.borderColor;
      s.style.boxShadow = glow > 0.01 ? `0 0 ${40 * glow}px rgb(10 114 240 / ${0.6 * glow})` : '';
    });

    stamps.forEach((s, j) => {
      const at = stamped + j * 0.09;
      const e = outCubic((t - at) / 0.12);
      s.style.opacity = clamp((t - at) / 0.05);
      s.style.transform = `rotate(${-9 + (j % 2) * 5}deg) scale(${2.4 - 1.4 * e})`;
    });

    const n = t < flip ? 0 : Math.min(DAYS.length - 1, 1 + Math.floor((t - flip) / step));
    day.textContent = DAYS[n];
    day.style.color = n === DAYS.length - 1 ? '#e5322b' : '';
    day.style.transform = `scale(${1 + pulse(t, lands, 0.4) * 0.25})`;
    day.style.transformOrigin = '0 50%';
  };
}

const TINTS = {
  red: ['248 211 205', '237 178 170', '205 95 87'],
  blue: ['214 227 250', '178 201 241', '83 135 224'],
  green: ['207 237 216', '170 216 184', '62 155 92'],
  amber: ['245 224 185', '217 192 147', '175 127 41'],
  cyan: ['197 236 249', '160 206 221', '69 154 183'],
};
const BLOCKS = [
  ['07:30', 'Gym', '1h', 'red', 'gym'],
  ['09:00', 'Finish slides', '2h', 'blue', 'work'],
  ['12:30', 'Call mum', '15m', 'green', 'call'],
  ['17:30', 'Groceries', '30m', 'amber', 'groceries'],
  ['19:00', 'Reply to Anna', '10m', 'cyan', 'message'],
];
const TOP = 640;
const SLOT = 156;

/** Syncday blue: the plans land as blocks with their times, then the Gym reminder buzzes in. */
function answer(layer, { word, start, cue }) {
  backdrop(layer, 'linear-gradient(165deg, #0a5fd6, #1f7bff 55%, #5aa2ff)');
  const cam = el('div', 'layer');
  const blocks = BLOCKS.map(([time, title, length, tint, icon]) => {
    const [fill, edge, accent] = TINTS[tint];
    const b = el('div', 'block', `<div class="sym">${symbol(icon)}</div><div class="tx"><div class="title">${title}</div><div class="sub">${length}</div></div><div class="done"></div>`);
    b.style.setProperty('--fill', `rgb(${fill})`);
    b.style.setProperty('--edge', `rgb(${edge})`);
    b.style.setProperty('--accent', `rgb(${accent})`);
    const clock = el('div', 'clock', time);
    cam.append(clock, b);
    return { b, clock };
  });
  const ping = note('<img class="ic" src="../app-icon.svg">', 'Gym', 'Starting now · 07:30');
  cam.append(ping);
  layer.append(cam);

  const land = word('syncday') - 0.05;
  const timed = word('own') - 0.1;
  const told = word('tells') - 0.1;
  const go = word('start') - 0.05;
  cue('whoosh', start - 0.2, 0.45);
  blocks.forEach((_, i) => cue('pop', land + i * 0.08 + 0.2, 0.45));
  blocks.forEach((_, i) => cue('tick', timed + i * 0.05, 0.3));
  cue('ding', told, 0.6);
  cue('buzz', told, 0.35);

  return (t) => {
    const [dx, dy] = buzzing(t, [told], 14);
    const zoom = steps(t, [[0, 1], [timed, 1.04], [told, 1.08]]);
    cam.style.transformOrigin = '540px 1100px';
    cam.style.transform = `translate(${dx}px, ${dy}px) scale(${zoom})`;
    blocks.forEach(({ b, clock }, i) => {
      const at = land + i * 0.08;
      const k = outBack((t - at) / 0.45, 1.3);
      const loose = 1 - k;
      const y = TOP + i * SLOT;
      b.style.opacity = clamp((t - at) / 0.1);
      b.style.transform = `translate(${200 + (noise(i + 3) - 0.5) * 300 * loose}px, ${y + 700 * loose}px) rotate(${(noise(i + 8) - 0.5) * 30 * loose}deg)`;
      const lit = i === 0 ? span(t, go, 0.15) : 0;
      b.style.boxShadow = lit > 0.01 ? `inset 8px 0 0 var(--accent), 0 0 0 ${8 * lit}px #ffd84d, 0 0 ${50 * lit}px rgb(255 216 77 / 0.7)` : '';
      const c = outCubic((t - timed - i * 0.05) / 0.3);
      clock.style.opacity = c;
      clock.style.color = mix([255, 255, 255], [255, 216, 77], pulse(t, timed + 0.4 + i * 0.05, 0.4));
      clock.style.transform = `translate(${60 - (1 - c) * 40}px, ${y}px)`;
    });
    const k = outBack((t - told) / 0.4);
    ping.style.opacity = clamp((t - told) / 0.08);
    ping.style.transform = `translateY(${1450 + (1 - k) * -90}px) scale(${0.94 + 0.06 * k})`;
  };
}
