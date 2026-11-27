// Team: a client call lands on top of your kid's school play, because work
// only ever saw a free evening. In Syncday the team sees you are busy, not
// why, and finds a time that suits everyone.
import { el, css, clamp, outBack, outCubic, inOut, span, pulse, noise, backdrop } from '../story/lib.js';
import { makePhone, ring, touch, press } from '../story/phone.js';
import { endCard } from '../story/outro.js';
import { SCREENS, rising, note, app, symbol, aim, glide, headroom } from './kit.js';

const STATUS = 'out/status-1752.png';
const HOUR = 190;
const FIRST = 16;
const TOP = 170;
const at = (hour) => TOP + (hour - FIRST) * HOUR;
const KNOCK = 192;

export const PARTS = [
  { scenes: ['hook', 'why'], make: evening },
  { scenes: ['busy', 'find'], make: availability, enter: { kind: 'iris', lead: 0.35, length: 0.55, from: 60 } },
  { scenes: ['end'], make: endCard('Your team, in sync.'), enter: { kind: 'iris', lead: 0, length: 0.6, from: 0 }, light: true },
];

function day(title, sub) {
  const cal = el('div', 'cal', `<div class="head">${title}<small>${sub}</small></div>`);
  for (let h = FIRST; h <= 21; h++) cal.append(css(el('div', 'hour', `<span>${h}:00</span>`), { top: `${at(h)}px` }));
  return cal;
}

const block = (cls, html, from, to) => css(el('div', `ev ${cls}`, html), { top: `${at(from) + 6}px`, height: `${(to - from) * HOUR - 12}px` });

/** Your Tuesday evening: the invite drops in and the call slams onto the play; then what work saw. */
function evening(layer, { word, cue }) {
  backdrop(layer, 'radial-gradient(130% 90% at 50% 25%, #2a2440, #0d0b16 60%, #060509)', false);
  const red = el('div', 'vignette');
  const flip = el('div', 'cal-flip');
  const front = day('Tuesday', 'Your evening');
  const play = block('play', '🎭 Tom\'s school play<div class="sub">Front row, finally <span class="heart">💛</span></div>', 18, 19.5);
  const heart = play.querySelector('.heart');
  const call = block('call', 'Client call<div class="sub">Priya Shah · 18:00 – 19:00</div>', 18, 19);
  const clash = css(el('div', 'clash'), { top: `${at(18) - 8}px`, height: `${1.5 * HOUR + KNOCK + 16}px` });
  front.append(play, call, clash);
  const back = day('Tuesday', 'What work saw');
  back.classList.add('back');
  const free = block('free', 'Free', 17.5, 21);
  back.append(free);
  flip.append(front, back);
  const invite = note(app('app-calendar', '#ff3b30'), 'Calendar', 'Priya Shah invited you: Client call, 18:00');
  layer.append(red, flip, invite);

  const ping = 0.1;
  const land = word('six') - 0.08;
  const turn = word('because') - 0.15;
  const seen = word('evening') - 0.1;
  const broken = word('play') + 0.05;
  cue('ding', ping, 0.7);
  cue('impact', land, 0.9);
  cue('whoosh', turn, 0.45);

  return (t) => {
    const k = outBack((t - ping) / 0.45);
    const gone = outCubic((t - land + 0.25) / 0.3);
    invite.style.opacity = clamp((t - ping) / 0.1) * (1 - gone);
    invite.style.transform = `translateY(${470 + (1 - k) * -120 + gone * 180}px) scale(${1 - gone * 0.15})`;

    const drop = clamp((t - land + 0.22) / 0.22) ** 2;
    const hit = Math.max(0, 1 - (t - land) / 0.5) * (t >= land ? 1 : 0);
    const tick = Math.floor(t * 60);
    call.style.opacity = clamp((t - land + 0.22) / 0.08);
    call.style.transform = `translateY(${(1 - drop) * -520}px) scale(${1 + (1 - drop) * 0.12})`;
    const knocked = t >= land ? outBack((t - land) / 0.35, 2) : 0;
    play.style.transform = `translate(${hit * 26 * (noise(tick) - 0.5)}px, ${KNOCK * knocked}px) rotate(${-1.8 * knocked}deg)`;
    play.style.opacity = t >= land ? 1 - 0.2 * outCubic((t - land) / 0.4) : 1;
    const beat = 0.5 + 0.5 * Math.sin((t - land) * 9);
    clash.style.opacity = t >= land ? clamp((t - land) / 0.12) * (0.6 + 0.4 * beat) : 0;
    clash.style.boxShadow = `0 0 ${20 + beat * 40}px rgb(255 69 58 / 0.85)`;
    red.style.opacity = t >= land ? 0.55 * clamp((t - land) / 0.2) + 0.35 * hit : 0;

    const spin = inOut((t - turn) / 0.65);
    const shake = hit * 18;
    const push = 1 + 0.06 * clamp((t - 0.3) / 7);
    flip.style.transform = `perspective(2600px) translate(${shake * (noise(tick + 1) - 0.5)}px, ${shake * (noise(tick + 2) - 0.5)}px) rotateY(${spin * 180}deg) scale(${push * (1 - Math.sin(Math.PI * spin) * 0.08)})`;
    heart.textContent = t < broken ? '💛' : '💔';
    heart.style.transform = `scale(${1 + pulse(t, broken, 0.4) * 0.8})`;
    free.style.transform = `scale(${1 + pulse(t, seen, 0.6) * 0.05})`;
    free.style.boxShadow = `0 0 ${pulse(t, seen, 0.6) * 60}px rgb(52 199 89 / 0.6)`;
  };
}

const ALEX = { x: 52, y: 600, w: 1066, h: 84, r: 42 };
const EVENING = { x: 940, y: 600, w: 100, h: 82, r: 30 };
const SLOTS = { x: 92, y: 1858, w: 986, h: 314, r: 52 };
const LATER = { x: 96, y: 2022, w: 978, h: 150, r: 46 };

/** Tuesday in Product team: Alex's private time shows only as busy, and the free times show below. */
function availability(layer, { word, start, cue }) {
  const gradient = 'linear-gradient(165deg, #3b2fb8, #6b63f2 50%, #a9a4ff)';
  backdrop(layer, gradient);
  const phone = makePhone({ statusFill: false, statusBar: STATUS, src: `${SCREENS}team-day4.png` });
  phone.node.style.transformOrigin = '0 0';
  layer.append(phone.node);
  const finger = touch(phone, 584, 2094);
  const m = ring(phone, ALEX);
  const top = headroom(layer, gradient);
  const tag = el('div', 'callout', `${symbol('lock')}Busy · private`);
  layer.append(tag);

  const from = start - 0.12;
  const busy = word('busy') - 0.12;
  const why = word('not') - 0.1;
  const finds = word('finds') - 0.2;
  const tap = word('everyone') - 0.05;
  cue('whoosh', start - 0.45, 0.5);
  cue('pop', why, 0.6);
  cue('tap', tap, 0.9);

  return (t) => {
    const near = span(t, start + 0.3, 0.8);
    const down = span(t, finds, 0.8);
    const fy = 700 + (2010 - 700) * down;
    const scale = 1 + 0.55 * near - 0.25 * down;
    const y = 975 + (1230 - 975) * down;
    phone.node.style.transform = `${rising(t, from)} ${aim(phone, 585, fy, scale, y)}`;
    top.style.opacity = near;

    glide(m, t, [[0, ALEX], [why - 0.1, EVENING], [finds + 0.2, SLOTS], [tap, LATER]]);
    m.style.opacity = span(t, busy, 0.2);
    m.style.transform = `scale(${1 + pulse(t, tap + 0.05, 0.45) * 0.04})`;
    press(finger, t, tap);

    const box = phone.space.getBoundingClientRect();
    const k = box.width / 1170;
    const shown = outBack((t - why) / 0.4, 2) * (1 - span(t, finds, 0.3));
    tag.style.opacity = clamp((t - why) / 0.1) * (1 - span(t, finds, 0.3));
    tag.style.transformOrigin = '85% 100%';
    tag.style.transform = `translate(${box.left + 1060 * k - tag.offsetWidth}px, ${box.top + 600 * k - tag.offsetHeight - 26}px) scale(${0.6 + 0.4 * shown})`;
  };
}
