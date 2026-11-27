// Chaos to calm: notifications pile up and bury the day, fall away, and the
// day's blocks drop in loose and snap into order on "made sense?".
import { el, css, clamp, lerp, outBack, outCubic, inCubic, span, noise, backdrop } from './lib.js';

const NOTE_TOP = 470;
const NOTE_SLOT = 156;

const person = (initials) => `<div class="ic mono">${initials}</div>`;
const app = (symbol, colour) => `<div class="ic app" style="background:${colour}"><img src="symbols/${symbol}.png"></div>`;

const NOTES = [
  [person('CM'), 'Coach Mike', 'Practice moved to 5 pm ⚽', 'now'],
  [person('M'), 'Mom', "Dinner's at six. Don't be late!", '2m ago'],
  [person('E'), 'Emma', 'Did you get the milk??', '4m ago'],
  [app('app-work', '#0a84ff'), 'Work', 'Meeting starts in 5 minutes', '6m ago'],
  [person('T'), 'Tom', 'Where are you? 😅', '9m ago'],
  [app('app-calendar', '#ff3b30'), 'Calendar', 'Dentist tomorrow · 8:00', '12m ago'],
  [app('app-group', '#30b0c7'), 'Family group', '14 new messages', '15m ago'],
  [app('app-bill', '#ff9f0a'), 'Reminder', 'Pay the electricity bill', '20m ago'],
  [person('CM'), 'Coach Mike', 'Bring your boots tomorrow!', 'now'],
  [app('app-work', '#0a84ff'), 'Work', 'Can you join a call at 6?', 'now'],
  [app('app-group', '#30b0c7'), 'Family group', '23 new messages', 'now'],
  [person('T'), 'Tom', '???', 'now'],
  [person('E'), 'Emma', 'Mum says hurry 😬', 'now'],
  [app('app-calendar', '#ff3b30'), 'Calendar', "Parents' evening · 18:30", 'now'],
  [person('M'), 'Mom', 'Call me back', 'now'],
  [app('app-reminder', '#ff9f0a'), 'Reminder', 'Gym bag!', 'now'],
];

const TINTS = {
  orange: ['249 218 189', '229 185 152', '195 111 39'],
  cyan: ['197 236 249', '160 206 221', '69 154 183'],
  amber: ['245 224 185', '217 192 147', '175 127 41'],
  red: ['248 211 205', '237 178 170', '205 95 87'],
  brown: ['238 224 213', '209 193 180', '159 130 105'],
};

/** The day as Syncday draws it, with the same tints, edges and symbols. */
const BLOCKS = [
  ['07:15', 'Breakfast', '30m', 'orange', 'breakfast'],
  ['07:45', 'School run', '30m', 'cyan', 'drive'],
  ['12:30', 'Lunch', '45m', 'amber', 'lunch'],
  ['15:30', 'Pick up the kids', '30m', 'cyan', 'drive'],
  ['18:00', 'Gym', '1h 15m', 'red', 'gym'],
  ['19:00', 'Dinner', '45m', 'brown', 'dinner'],
];
const BLOCK_TOP = 520;
const BLOCK_SLOT = 152;

export function intro(layer, { word, end }) {
  backdrop(layer, 'radial-gradient(120% 80% at 50% 40%, #1a1f3a, #070a14)', false);
  const red = css(el('div', 'bg'), { background: 'radial-gradient(90% 70% at 50% 55%, rgb(255 59 48 / 0), rgb(255 59 48 / 0.38))' });
  const calm = css(el('div', 'layer'), { opacity: 0 });
  backdrop(calm, 'linear-gradient(170deg, #142349, #1f3f86 55%, #2f6bff)');
  const wall = el('div', 'layer');
  const day = el('div', 'layer');
  layer.append(red, calm, wall, day);

  const notes = NOTES.map(([icon, who, msg, when]) => {
    const n = el('div', 'note', `${icon}<div class="tx"><div class="hd"><span class="who">${who}</span><span class="when">${when}</span></div><div class="msg">${msg}</div></div>`);
    wall.append(n);
    return n;
  });
  const flood = word('milk') + 0.45;
  const arrive = [0.25, 0.7, 1.15, 1.6, 2.05, 2.5, 2.95, 3.45, ...NOTES.slice(8).map((_, i) => flood + i * 0.12)];
  const spot = [
    [0, word('practice') - 0.1, word("dinner's") - 0.15],
    [1, word("dinner's") - 0.1, word('and') - 0.1],
    [2, word('somebody') - 0.15, flood],
  ];
  const turn = word('what') - 0.12;

  const blocks = BLOCKS.map(([time, title, length, tint, symbol]) => {
    const [fill, edge, accent] = TINTS[tint];
    const b = el('div', 'block', `<div class="sym"><img src="symbols/${symbol}.png"></div><div class="tx"><div class="title">${title}</div><div class="sub">${length}</div></div><div class="done"></div>`);
    b.style.setProperty('--fill', `rgb(${fill})`);
    b.style.setProperty('--edge', `rgb(${edge})`);
    b.style.setProperty('--accent', `rgb(${accent})`);
    const clock = el('div', 'clock', time);
    day.append(clock, b);
    return { b, clock };
  });
  const snap = word('made') - 0.05;
  const gather = end - 0.1;

  return (t) => {
    const settled = t >= turn;
    const amp = settled ? 0 : clamp((t - 3.5) / 6) * 10 + clamp((t - flood) / 0.8) * 10;
    const tick = Math.floor(t * 24);
    wall.style.transform = `translate(${(noise(tick) - 0.5) * amp}px, ${(noise(tick + 7) - 0.5) * amp}px)`;
    red.style.opacity = settled ? (1 - span(t, turn, 0.7)) * 0.9 : clamp((t - 2.5) / 7) * (0.8 + 0.2 * Math.sin(t * 9));
    calm.style.opacity = span(t, turn + 0.1, 1.0);

    const lit = spot.map(([, from, to]) => clamp((t - from) / 0.15) * (1 - clamp((t - to) / 0.2)));
    const anyLit = Math.max(...lit);
    notes.forEach((n, i) => {
      const a = arrive[i];
      if (t < a) { n.style.display = 'none'; return; }
      const below = arrive.reduce((s, b, j) => (j > i && t >= b ? s + outCubic((t - b) / 0.35) : s), 0);
      const shown = t - a - 0.06;
      const k = outBack(shown / 0.4);
      const mine = spot.reduce((s, [index], j) => (index === i ? Math.max(s, lit[j]) : s), 0);
      const fall = Math.max(0, t - turn - noise(i + 5) * 0.3);
      const y = NOTE_TOP + below * NOTE_SLOT + (1 - k) * -50 + 3500 * fall * fall;
      n.style.display = y > 2100 ? 'none' : 'flex';
      n.style.opacity = clamp(shown / 0.12) * (1 - (anyLit - mine) * 0.55);
      n.style.transform = `translateY(${y}px) rotate(${(noise(i + 9) - 0.5) * 70 * clamp(fall / 0.5)}deg) scale(${(0.96 + 0.04 * k) * (1 + mine * 0.04)})`;
      n.style.boxShadow = mine > 0.02 ? `0 0 0 ${7 * mine}px rgb(255 216 77), 0 0 ${60 * mine}px rgb(255 216 77 / 0.6)` : '';
      n.style.zIndex = 100 - Math.round(below);
    });

    blocks.forEach(({ b, clock }, i) => {
      const drop = outBack((t - (turn + 0.85 + i * 0.2)) / 0.5);
      const order = outBack((t - snap - i * 0.035) / 0.5, 1.2);
      const loose = 1 - order;
      const x = 200 + (noise(i + 11) - 0.5) * 180 * loose;
      const y = BLOCK_TOP + i * BLOCK_SLOT + ((noise(i + 23) - 0.5) * 130 + (1 - drop) * -120) * loose;
      const away = inCubic((t - gather - i * 0.02) / 0.4);
      const gx = lerp(x, 540 - 410, away);
      const gy = lerp(y, 960 - 66, away);
      b.style.opacity = clamp((t - (turn + 0.85 + i * 0.2)) / 0.15) * (1 - away);
      b.style.transform = `translate(${gx}px, ${gy}px) rotate(${(noise(i + 37) - 0.5) * 16 * loose}deg) scale(${1 - away * 0.8})`;
      clock.style.opacity = span(t, snap + 0.2 + i * 0.04, 0.25) * (1 - span(t, gather - 0.1, 0.15));
      clock.style.transform = `translate(60px, ${BLOCK_TOP + i * BLOCK_SLOT}px)`;
    });
  };
}

/** The app icon lands where the day gathered; the next scene opens out of it. */
export function meet(layer, { word, end }) {
  const icon = el('img', 'icon');
  icon.src = '../app-icon.svg';
  layer.append(icon);
  const land = word('meet') - 0.1;
  return (t) => {
    const k = outBack((t - land) / 0.45);
    const out = span(t, end - 0.45, 0.3);
    icon.style.opacity = clamp((t - land) / 0.1) * (1 - out);
    icon.style.transform = `scale(${k * (1 + out * 0.2)}) rotate(${(1 - k) * -20}deg)`;
  };
}
