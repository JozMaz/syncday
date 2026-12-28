// Lost: you open your calendar and it is a wall of events on top of each
// other, so you cannot tell where you should be right now. A calendar shows
// everything, so you see nothing; Syncday turns it into one clear day with
// what is on now and what is next.
import { el, clamp, lerp, outBack, outCubic, span, pulse, noise, backdrop } from '../story/lib.js';
import { endCard } from '../story/outro.js';
import { steps, dayBlock } from './kit.js';
import { mood, calendar, place, popAt, shakeAt } from './thoughts.js';
import { DUSK, CARD, NOW_Y, MESS, messyDay, chip } from './calendar.js';

export const PARTS = [
  { scenes: ['hook', 'pile', 'lost'], make: mess },
  { scenes: ['problem', 'nothing'], make: blind, enter: { kind: 'iris', lead: 0.1, length: 0.35, from: 40 }, light: true },
  { scenes: ['answer'], make: answer, enter: { kind: 'iris', lead: 0.1, length: 0.4, from: 40 } },
  { scenes: ['end'], make: endCard('Your day, in sync.'), enter: { kind: 'iris', lead: 0, length: 0.5, from: 0 }, light: true },
];

const PAGE = [540, 1180];
const NOW_AT = CARD.y + NOW_Y;
const NAMED = ['work', 'gym', 'kids', 'dinner'];

/**
 * A tap on the calendar opens a day crammed with events; each one named lifts
 * out, then all of them pile up at once on the red line of now, a dizzy face
 * asks where to be, and a red "?" slams over the pile.
 */
function mess(layer, { word, cue }) {
  backdrop(layer, DUSK, false);
  const red = el('div', 'vignette');
  const cam = el('div', 'layer');
  const page = calendar('TUE', '16');
  const touch = el('div', 'touch');
  Object.assign(touch.style, { left: 0, top: 0, margin: 0 });
  const { card, count, events, now, time } = messyDay();
  const dizzy = mood('😵‍💫');
  const question = el('div', 'lost-q', '?');
  cam.append(card, page, touch, dizzy, question);
  layer.append(red, cam);

  const tap = word('open') - 0.05;
  const slam = word('this') - 0.08;
  const named = NAMED.map((w) => word(w) - 0.05);
  const all = word('all') - 0.05;
  const lined = word('where') - 0.1;
  const lost = word('should') - 0.05;
  const boom = word('right') - 0.04;
  const shown = events.map((_, i) => slam + 0.12 + i * 0.025);
  const piles = events.map((_, i) => [(noise(i + 2) - 0.5) * 430, NOW_Y + (noise(i + 17) - 0.5) * 400, (noise(i + 31) - 0.5) * 24]);

  cue('impact', slam, 0.5);
  named.forEach((at) => cue('pop', at + 0.1, 0.4));
  cue('pop', all + 0.1, 0.3);
  cue('pop', lost + 0.1, 0.3);
  cue('impact', boom, 0.55);

  return (t) => {
    const panic = t >= boom ? Math.max(0, 1 - (t - boom) / 0.6) : 0;
    const zoom = steps(t, [[0, 1.08], [slam, 1], [named[0], 1.03], [all, 1], [lined, 1.05], [boom, 1.1]]);
    cam.style.transformOrigin = `540px ${NOW_AT}px`;
    cam.style.transform = `translate(${shakeAt(t, 3, 26 * panic)}px, ${shakeAt(t, 9, 26 * panic)}px) scale(${zoom})`;

    const gone = outCubic((t - slam) / 0.15);
    const lean = 1 + 0.12 * span(t, tap + 0.3, Math.max(0.3, slam - tap - 0.3)) - pulse(t, tap, 0.25) * 0.1;
    page.style.opacity = 1 - gone;
    place(page, PAGE[0], PAGE[1] + Math.sin(t * 3) * 8, 0, 1.2 * lean * (1 + 1.6 * gone));
    touch.style.opacity = pulse(t, tap - 0.08, 0.5);
    place(touch, 570, 1210, 0, 1 - 0.2 * span(t, tap, 0.1));

    const open = outBack((t - slam) / 0.4, 1.3);
    card.style.opacity = clamp((t - slam) / 0.05);
    place(card, lerp(PAGE[0], CARD.x + CARD.w / 2, open), lerp(PAGE[1], CARD.y + CARD.h / 2, open), 0, 0.3 + 0.7 * open);
    const n = shown.filter((at) => t >= at).length;
    if (count.dataset.n !== String(n)) {
      count.dataset.n = String(n);
      count.textContent = `${n} events`;
    }

    const gather = outBack((t - all) / 0.45, 1.4);
    events.forEach(({ node, box, key }, i) => {
      const pop = outBack((t - shown[i]) / 0.25, 2);
      const j = NAMED.indexOf(key);
      const lift = j < 0 ? 0 : span(t, named[j], 0.12) * (1 - span(t, named[j + 1] ?? all, 0.12));
      const [jx, jy, r] = piles[i];
      const dx = (CARD.w / 2 + jx - box.x - box.w / 2) * gather + shakeAt(t, i, 12 * panic);
      const dy = (jy - box.y - box.h / 2) * gather + shakeAt(t, i + 5, 12 * panic);
      node.style.opacity = clamp((t - shown[i]) / 0.05);
      node.classList.toggle('lift', lift > 0.01);
      node.style.boxShadow = lift > 0.01 ? `0 0 0 ${6 * lift}px #fff, 0 24px 60px rgb(0 0 0 / ${0.6 * lift})` : '';
      node.style.transform = `translate(${dx}px, ${dy}px) rotate(${r * gather}deg) scale(${(0.6 + 0.4 * pop) * (1 + 0.5 * lift)})`;
    });

    now.style.opacity = clamp((t - lined) / 0.04);
    now.style.transform = `scaleX(${outCubic((t - lined) / 0.25)}) scaleY(${1 + pulse(t, boom, 0.4)})`;
    time.style.opacity = clamp((t - lined) / 0.06);
    time.style.transform = `scale(${0.5 + 0.5 * outBack((t - lined) / 0.3, 2)})`;

    popAt(dizzy, t, lost, 225 + shakeAt(t, 1, 30 * panic), 1590, -8 + Math.sin(t * 9) * 4 * span(t, lost, 0.3), 0.4, 0.8);
    const e = outCubic((t - boom) / 0.14);
    question.style.opacity = clamp((t - boom) / 0.05);
    place(question, 540, NOW_AT, 8, (2.6 - 1.6 * e) * (1 + pulse(t, boom + 0.15, 0.3) * 0.1));

    red.style.opacity = span(t, boom, 0.1) * 0.7 + pulse(t, boom, 0.5) * 0.3;
  };
}

/**
 * Yellow: the calendar page, and on "everything" every event bursts out of
 * it; they blur away as you "see", and a see-no-evil monkey slams on "nothing".
 */
function blind(layer, { word, start, cue }) {
  backdrop(layer, 'linear-gradient(165deg, #ffe680, #ffd84d 55%, #ffc53d)');
  const cam = el('div', 'layer');
  const page = calendar('TUE', '16');
  const chips = MESS.map((_, i) => chip(i));
  const monkey = mood('🙈');
  cam.append(page, ...chips, monkey);
  layer.append(cam);

  const open = start - 0.1;
  const paged = word('calendar') - 0.08;
  const burst = word('everything') - 0.04;
  const fog = word('see') - 0.1;
  const shut = word('nothing') - 0.04;
  const spots = chips.map((_, i) => {
    const a = (i / chips.length) * Math.PI * 2 + (noise(i + 3) - 0.5) * 0.4;
    const x = PAGE[0] + Math.cos(a) * (290 + noise(i + 7) * 90);
    const y = PAGE[1] + Math.sin(a) * (430 + noise(i + 13) * 110);
    return [clamp(x, 250, 830), clamp(y, 660, 1720), (noise(i + 19) - 0.5) * 18];
  });

  cue('whoosh', open - 0.5, 0.35);
  cue('pop', paged + 0.1, 0.35);
  cue('pop', burst + 0.05, 0.45);
  cue('impact', shut, 0.5);

  return (t) => {
    const settle = 1 + 0.12 * (1 - outCubic((t - open) / 0.45));
    const zoom = steps(t, [[0, 1], [paged, 1.04], [burst, 0.98], [shut, 1.06]]);
    const jolt = pulse(t, shut, 0.45);
    cam.style.transformOrigin = `${PAGE[0]}px ${PAGE[1]}px`;
    cam.style.transform = `translate(${shakeAt(t, 2, 18 * jolt)}px, ${shakeAt(t, 6, 18 * jolt)}px) scale(${settle * zoom})`;

    const blur = 16 * span(t, fog, 0.45);
    popAt(page, t, paged, ...PAGE, -3, 0.4, 1.25);
    page.style.filter = blur > 0.1 ? `blur(${blur * 0.6}px)` : '';

    const out = outCubic((t - burst) / 0.4);
    chips.forEach((c, i) => {
      const [x, y, r] = spots[i];
      const drift = Math.sin(t * 2 + i) * 6;
      c.style.opacity = clamp((t - burst) / 0.05) * (1 - 0.45 * span(t, fog, 0.45));
      c.style.filter = blur > 0.1 ? `blur(${blur}px)` : '';
      place(c, lerp(PAGE[0], x, out), lerp(PAGE[1], y, out) + drift, r * out, 0.4 + 0.6 * out);
    });

    const e = outCubic((t - shut) / 0.14);
    monkey.style.opacity = clamp((t - shut) / 0.05);
    place(monkey, PAGE[0], PAGE[1], -4, (2.4 - 1.4 * e) * (1 + pulse(t, shut + 0.15, 0.3) * 0.08));
  };
}

const PLAN = [
  ['09:00', 'Work meeting', '1h 30m', 'blue', 'work'],
  ['12:45', 'Gym', '1h', 'red', 'gym'],
  ['14:00', "Kids' practice", '1h 30m', 'cyan', 'drive'],
  ['15:30', 'Call mum', '15m', 'green', 'call'],
  ['18:45', 'Dinner with Sam', '1h 15m', 'amber', 'dinner'],
];
const TOP = 680;
const SLOT = 166;
const NOW = 2;

/**
 * Syncday blue: the events land as the day's blocks with their times, the
 * morning's are ticked off, and "now" and "next" tag the two that matter.
 */
function answer(layer, { word, start, cue }) {
  backdrop(layer, 'linear-gradient(165deg, #0a5fd6, #1f7bff 55%, #5aa2ff)');
  const cam = el('div', 'layer');
  const blocks = PLAN.map(([at, title, length, tint, icon]) => {
    const b = dayBlock(title, length, tint, icon);
    const clock = el('div', 'clock', at);
    cam.append(clock, b);
    return { b, clock, done: b.querySelector('.done') };
  });
  const nowTag = el('div', 'flag now', 'NOW');
  const nextTag = el('div', 'flag next', 'NEXT');
  cam.append(nowTag, nextTag);
  layer.append(cam);

  const land = word('syncday') - 0.05;
  const clear = word('clear') - 0.1;
  const nowAt = word('now') - 0.06;
  const nextAt = word('next') - 0.06;
  cue('impact', start - 0.05, 0.4);
  blocks.forEach((_, i) => cue('tick', land + i * 0.08 + 0.2, 0.3));
  cue('tap', nowAt, 0.35);
  cue('tap', nextAt, 0.35);

  return (t) => {
    const zoom = steps(t, [[0, 1], [clear, 1.03], [nowAt, 1.06], [nextAt, 1.08]]);
    const focus = TOP + (NOW + steps(t, [[0, 0], [nextAt, 1]], 0.3) * 0.5) * SLOT + 66;
    cam.style.transformOrigin = `540px ${focus}px`;
    cam.style.transform = `scale(${zoom})`;
    blocks.forEach(({ b, clock, done }, i) => {
      const at = land + i * 0.08;
      const k = outBack((t - at) / 0.45, 1.3);
      const loose = 1 - k;
      const y = TOP + i * SLOT;
      const past = i < NOW ? span(t, clear + i * 0.1, 0.2) : 0;
      done.classList.toggle('ticked', past > 0.5);
      b.style.opacity = clamp((t - at) / 0.1) * (1 - 0.4 * past);
      b.style.transform = `translate(${200 + (noise(i + 3) - 0.5) * 400 * loose}px, ${y + 800 * loose}px) rotate(${(noise(i + 8) - 0.5) * 36 * loose}deg)`;
      const lit = i === NOW ? span(t, nowAt, 0.15) : i === NOW + 1 ? span(t, nextAt, 0.15) * 0.6 : 0;
      const ring = i === NOW ? '#ffd84d' : '#fff';
      b.style.boxShadow = lit > 0.01 ? `inset 8px 0 0 var(--accent), 0 0 0 ${8 * lit}px ${ring}, 0 0 ${50 * lit}px rgb(255 216 77 / ${0.7 * lit})` : '';
      const c = outCubic((t - clear - i * 0.05) / 0.3);
      clock.style.opacity = c;
      clock.style.transform = `translate(${60 - (1 - c) * 40}px, ${y}px)`;
    });
    popAt(nowTag, t, nowAt, 890, TOP + NOW * SLOT, 4, 0.3);
    popAt(nextTag, t, nextAt, 890, TOP + (NOW + 1) * SLOT, -3, 0.3);
  };
}
