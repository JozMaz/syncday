// Awake: at 3 AM the brain remembers the electricity bill, then the dentist,
// Mom's birthday and a school form due yesterday. A head is no calendar: it
// knows no "when", only "now". Syncday gives each its time, reminds you on
// time, and you sleep.
import { el, clamp, lerp, outBack, outCubic, inCubic, span, pulse, noise, backdrop } from '../story/lib.js';
import { endCard } from '../story/outro.js';
import { note, steps, buzzing, dayBlock } from './kit.js';
import { NIGHT, THOUGHTS, WORRIES, thought, worry, mood, alarm, calendar, stamp, place, popAt, shakeAt, snoozing, snore } from './thoughts.js';

export const PARTS = [
  { scenes: ['hook', 'pile'], make: night },
  { scenes: ['problem', 'now'], make: head, enter: { kind: 'iris', lead: 0.1, length: 0.35, from: 40 }, light: true },
  { scenes: ['answer', 'sleep'], make: answer, enter: { kind: 'iris', lead: 0.1, length: 0.4, from: 40 } },
  { scenes: ['end'], make: endCard('Your day, in sync.'), enter: { kind: 'iris', lead: 0, length: 0.5, from: 0 }, light: true },
];

const SLEEPER = [540, 1190];

/**
 * 3 AM: the red clock slams in over a sleeper, who wakes as the bill pops up;
 * the dentist, the birthday and the form follow, the form is stamped overdue,
 * and a flood of smaller worries fills the night.
 */
function night(layer, { word, cue }) {
  backdrop(layer, NIGHT, false);
  const red = el('div', 'vignette');
  const cam = el('div', 'layer');
  const clock = alarm('03:00');
  const sleeper = mood('😴');
  const zs = snoozing();
  const cards = THOUGHTS.map(thought);
  const late = stamp('OVERDUE');
  cards[3].append(late);
  const worries = WORRIES.map(worry);
  cam.append(clock, sleeper, ...zs, ...cards, ...worries);
  layer.append(red, cam);

  const land = word('3') - 0.06;
  const wake = word('remembers') - 0.05;
  const shown = [word('electricity') - 0.05, word('dentist') - 0.1, word("mom's") - 0.08, word('school') - 0.05];
  const overdue = word('yesterday') - 0.02;
  const flood = word('yesterday') + 0.45;
  const spots = WORRIES.map((_, i) => [120 + noise(i + 11) * 840, 860 + noise(i + 29) * 900, (noise(i + 5) - 0.5) * 24]);

  cue('impact', land, 0.5);
  shown.forEach((at) => cue('pop', at + 0.1, 0.4));
  cue('impact', overdue, 0.45);
  worries.forEach((_, i) => cue('pop', flood + i * 0.06, 0.22));

  return (t) => {
    const k = outBack((t - land) / 0.35);
    clock.style.opacity = clamp((t - land + 0.04) / 0.06);
    place(clock, 540, 700, 0, (1.5 - 0.5 * k) * (1 + pulse(t, land, 0.35) * 0.06));
    clock.querySelector('.colon').style.opacity = Math.floor(t * 2) % 2 ? 0.25 : 1;

    const face = t < wake ? '😴' : t < overdue ? '😳' : '😱';
    if (sleeper.textContent !== face) sleeper.textContent = face;
    const jolt = pulse(t, wake, 0.3) * 0.22 + pulse(t, overdue, 0.4) * 0.28;
    const panic = t >= overdue ? Math.max(0, 1 - (t - overdue) / 0.6) : 0;
    place(sleeper, SLEEPER[0] + shakeAt(t, 1, 40 * panic), SLEEPER[1], shakeAt(t, 7, 10 * panic), 1 + jolt);
    snore(zs, t, SLEEPER[0] + 130, SLEEPER[1] - 150, 1 - span(t, wake, 0.15), 170);

    cards.forEach((c, i) => {
      const { x, y, r } = THOUGHTS[i];
      const wobble = Math.sin(t * 3 + i * 2) * 1.5;
      popAt(c, t, shown[i], x + shakeAt(t, i, 18 * panic), y + shakeAt(t, i + 4, 18 * panic), r + wobble);
    });
    const e = outCubic((t - overdue) / 0.12);
    late.style.opacity = clamp((t - overdue) / 0.05);
    late.style.transform = `rotate(-8deg) scale(${2.4 - 1.4 * e})`;

    worries.forEach((w, i) => popAt(w, t, flood + i * 0.06, ...spots[i], 0.3));

    red.style.opacity = span(t, overdue, 0.1) * 0.75 + pulse(t, overdue, 0.5) * 0.3;
    const zoom = steps(t, [[0, 1.06], [land, 1], [wake, 1.05], [shown[0], 1], [overdue, 1.08], [flood, 1.02]]);
    cam.style.transformOrigin = `${SLEEPER[0]}px ${SLEEPER[1]}px`;
    cam.style.transform = `translate(${shakeAt(t, 3, 24 * panic)}px, ${shakeAt(t, 9, 24 * panic)}px) scale(${zoom})`;
  };
}

const BRAIN = [540, 1270];
const SPREAD = [
  [350, 700, -8], [760, 780, 7], [340, 1650, 5], [740, 1570, -6],
  [190, 960, -10], [890, 990, 9], [175, 1250, 6], [905, 1260, -8], [240, 1450, -5], [840, 1410, 7], [540, 1790, -3], [540, 610, 4],
];

/**
 * Yellow: a brain, "≠" and a calendar page. The page falls away, "When?" is
 * struck out, and on "right now" every worry bursts out of the brain at once.
 */
function head(layer, { word, start, cue }) {
  backdrop(layer, 'linear-gradient(165deg, #ffe680, #ffd84d 55%, #ffc53d)');
  const cam = el('div', 'layer');
  const brain = mood('🧠');
  const ne = el('div', 'ne', '≠');
  const page = calendar('TUE', '12');
  const question = el('div', 'asked', 'When?<i class="strike"></i>');
  const strike = question.lastChild;
  const burst = [...THOUGHTS.map(thought), ...WORRIES.slice(0, SPREAD.length - THOUGHTS.length).map(worry)];
  const shout = el('div', 'shout', 'NOW');
  cam.append(page, ne, brain, question, ...burst, shout);
  layer.append(cam);

  const open = start - 0.1;
  const thinks = word('head') - 0.06;
  const isnt = word("isn't") - 0.05;
  const paged = word('calendar') - 0.08;
  const away = word("doesn't") - 0.05;
  const asked = word('when') - 0.08;
  const struck = word('only') - 0.13;
  const boom = word('right') - 0.04;

  cue('whoosh', open - 0.5, 0.35);
  cue('pop', thinks + 0.08, 0.35);
  cue('tap', isnt, 0.35);
  cue('pop', paged + 0.1, 0.35);
  cue('pop', asked, 0.35);
  cue('tap', struck, 0.5);
  cue('impact', boom, 0.55);

  return (t) => {
    const settle = 1 + 0.12 * (1 - outCubic((t - open) / 0.45));
    const zoom = steps(t, [[0, 1], [thinks, 1.04], [paged, 1.08], [away, 1], [boom, 1.03]]);
    const rage = span(t, word('only') - 0.1, 0.5) * (1 - span(t, boom + 0.5, 0.6));
    cam.style.transformOrigin = `${BRAIN[0]}px ${BRAIN[1]}px`;
    cam.style.transform = `translate(${shakeAt(t, 2, 14 * rage)}px, ${shakeAt(t, 6, 14 * rage)}px) scale(${settle * zoom})`;

    const centre = span(t, away, 0.4);
    const k = outBack((t - thinks) / 0.35, 2);
    brain.style.opacity = clamp((t - thinks) / 0.06);
    const grow = (0.3 + 0.7 * k) * (1 + rage * 0.12 + pulse(t, boom, 0.4) * 0.3);
    place(brain, lerp(290, BRAIN[0], centre) + shakeAt(t, 4, 30 * rage), lerp(1180, BRAIN[1], centre), shakeAt(t, 8, 12 * rage), grow);

    popAt(ne, t, isnt, 545, 1180);
    ne.style.opacity = clamp((t - isnt) / 0.06) * (1 - span(t, away, 0.2));
    const fall = inCubic((t - away) / 0.6);
    popAt(page, t, paged, 800 + fall * 120, 1180 + fall * 1100, 8 + fall * 40);

    popAt(question, t, asked, 540, 820, -3);
    question.style.opacity = clamp((t - asked) / 0.06) * (1 - span(t, boom, 0.15));
    strike.style.transform = `scaleX(${outCubic((t - struck) / 0.15)})`;

    const out = outCubic((t - boom) / 0.4);
    burst.forEach((b, i) => {
      const [x, y, r] = SPREAD[i];
      b.style.opacity = clamp((t - boom) / 0.05);
      place(b, lerp(BRAIN[0], x, out) + shakeAt(t, i, 10), lerp(BRAIN[1], y, out) + shakeAt(t, i + 9, 10), r * out, 0.4 + 0.6 * out);
    });
    const e = outCubic((t - boom) / 0.14);
    shout.style.opacity = clamp((t - boom) / 0.05);
    place(shout, 540, 1060, -6, (2.6 - 1.6 * e) * (1 + pulse(t, boom + 0.15, 0.3) * 0.1));
  };
}

const PLAN = [
  ['08:30', 'Electricity bill', '5m', 'amber', 'bill'],
  ['10:00', 'Call the dentist', '10m', 'green', 'call'],
  ['16:00', 'School form', '5m', 'blue', 'form'],
  ['18:30', "Mom's birthday", '2h', 'red', 'gift'],
];
const TOP = 640;
const SLOT = 156;

/**
 * Syncday blue: the four worries land as blocks with their times, the bill's
 * reminder buzzes in on time, and the night falls back: the same clock, calm,
 * over someone asleep.
 */
function answer(layer, { word, start, cue }) {
  backdrop(layer, 'linear-gradient(165deg, #0a5fd6, #1f7bff 55%, #5aa2ff)');
  const cam = el('div', 'layer');
  const blocks = PLAN.map(([time, title, length, tint, icon]) => {
    const b = dayBlock(title, length, tint, icon);
    const clock = el('div', 'clock', time);
    cam.append(clock, b);
    return { b, clock };
  });
  const ping = note('<img class="ic" src="../app-icon.svg">', 'Electricity bill', 'Starting now · 08:30');
  cam.append(ping);
  const dark = el('div', 'layer');
  backdrop(dark, NIGHT, false);
  const calm = alarm('03:00');
  calm.classList.add('calm');
  const sleeper = mood('😴');
  const zs = snoozing();
  dark.append(calm, sleeper, ...zs);
  layer.append(cam, dark);

  const land = word('syncday') - 0.05;
  const timed = word('reminds') - 0.1;
  const told = word('on') - 0.08;
  const dusk = word('and') - 0.2;
  const asleep = word('sleep') - 0.2;
  cue('impact', start - 0.05, 0.4);
  blocks.forEach((_, i) => cue('tick', land + i * 0.08 + 0.2, 0.3));
  cue('buzz', told, 0.4);

  return (t) => {
    const [dx, dy] = buzzing(t, [told], 14);
    const zoom = steps(t, [[0, 1], [timed, 1.04], [told, 1.08]]);
    cam.style.transformOrigin = '540px 1000px';
    cam.style.transform = `translate(${dx}px, ${dy}px) scale(${zoom})`;
    blocks.forEach(({ b, clock }, i) => {
      const at = land + i * 0.08;
      const k = outBack((t - at) / 0.45, 1.3);
      const loose = 1 - k;
      const y = TOP + i * SLOT;
      b.style.opacity = clamp((t - at) / 0.1);
      b.style.transform = `translate(${200 + (noise(i + 3) - 0.5) * 400 * loose}px, ${y + 800 * loose}px) rotate(${(noise(i + 8) - 0.5) * 36 * loose}deg)`;
      const lit = i === 0 ? span(t, told, 0.15) : 0;
      b.style.boxShadow = lit > 0.01 ? `inset 8px 0 0 var(--accent), 0 0 0 ${8 * lit}px #ffd84d, 0 0 ${50 * lit}px rgb(255 216 77 / 0.7)` : '';
      const c = outCubic((t - timed - i * 0.05) / 0.3);
      clock.style.opacity = c;
      clock.style.transform = `translate(${60 - (1 - c) * 40}px, ${y}px)`;
    });
    const k = outBack((t - told) / 0.4);
    ping.style.opacity = clamp((t - told) / 0.08);
    ping.style.transform = `translateY(${1450 + (1 - k) * -90}px) scale(${0.94 + 0.06 * k})`;

    dark.style.opacity = span(t, dusk, 0.5);
    place(calm, 540, 700, 0, 1 + 0.06 * (1 - outCubic((t - dusk) / 0.8)));
    const rest = popAt(sleeper, t, asleep, ...SLEEPER, 0, 0.5);
    snore(zs, t, SLEEPER[0] + 130, SLEEPER[1] - 150, clamp(rest), 170);
  };
}
