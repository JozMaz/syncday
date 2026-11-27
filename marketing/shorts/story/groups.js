// Sharing: the family's group with its people stepping out, a carousel of
// family, team and club, then one feature per scene with its highlight.
import { el, css, clamp, lerp, outBack, inCubic, span, pulse, backdrop } from './lib.js';
import { makePhone, ring, SHOTS } from './phone.js';

const PEOPLE = [
  ['AM', '#4f8ef7', 'Alex', 176, 110, 760],
  ['EM', '#f2558a', 'Emma', 264, 970, 700],
  ['TM', '#35c26b', 'Tom', 352, 110, 1080],
];
const SHARED = ['en-2-family', 'en-12-team', 'en-13-club'];

export function family(layer, { word }) {
  backdrop(layer, 'linear-gradient(165deg, #e0452a, #f2643c 50%, #ff9a63)');
  const phones = SHARED.map((shot) => makePhone({ src: `${SHOTS}${shot}.png` }));
  phones.forEach((p) => layer.append(p.node));
  const bubbles = PEOPLE.map(([initials, colour, name, chipX, x, y]) => {
    const b = el('div', 'person', `${initials}<span>${name}</span>`);
    b.style.background = colour;
    layer.append(b);
    return { b, from: phones[0].at(chipX, 736), to: [x, y] };
  });
  const out = word('people') - 0.12;
  const back = word('your') - 0.25;
  const fan = word('your');
  const team = word('team') - 0.12;
  const club = word('club') - 0.12;
  const said = [word('family'), word('team'), word('club')];

  return (t) => {
    bubbles.forEach(({ b, from, to }, i) => {
      const go = outBack((t - out - i * 0.09) / 0.55, 1.4);
      const home = inCubic((t - back - i * 0.04) / 0.3);
      const k2 = go * (1 - home);
      b.style.opacity = clamp((t - out - i * 0.09) / 0.12) * (1 - home);
      b.style.transform = `translate(${lerp(from[0], to[0], k2) - 75}px, ${lerp(from[1], to[1], k2) - 75}px) scale(${0.3 + 0.7 * Math.min(1, go) - home * 0.5})`;
    });
    const f = span(t, team, 0.45) + span(t, club, 0.45);
    const opened = span(t, fan, 0.5);
    phones.forEach((p, i) => {
      const d = i - f;
      const side = Math.min(1, Math.abs(d));
      const scale = lerp(1, 0.86 - 0.16 * side, i === 0 ? opened : 1);
      const enter = i === 0 ? 1 : opened;
      const x = d * 410 + (1 - enter) * 700;
      const lit = pulse(t, said[i] - 0.05, 0.6) * 0.04;
      p.node.style.opacity = (i === 0 ? 1 : clamp(enter * 1.5)) * clamp(2 - Math.abs(d));
      p.node.style.zIndex = 10 - Math.round(Math.abs(d) * 2);
      p.node.style.filter = side > 0.01 ? `brightness(${1 - 0.28 * side})` : 'none';
      p.node.style.transform = `perspective(2200px) translateX(${x}px) rotateY(${-d * 24}deg) scale(${scale + lit})`;
    });
  };
}

/** One feature: a phone that pushes in, and its highlight drawn on cue. */
export function feature(gradient, shot, cue) {
  return (layer, part) => {
    backdrop(layer, gradient);
    const phone = makePhone({ src: `${SHOTS}${shot}.png` });
    layer.append(phone.node);
    return cue(phone, part);
  };
}

export const free = feature('linear-gradient(165deg, #4a35e0, #6a55f5 50%, #9a86ff)', 'en-3-free', (phone, { word }) => {
  const rows = { x: 36, y: 466, w: 1098, h: 498, r: 60 };
  const slots = { x: 88, y: 1744, w: 994, h: 328, r: 52 };
  const m = ring(phone, rows);
  const glide = word('free') - 0.3;
  return (t) => {
    const k = span(t, glide, 0.4);
    const box = Object.fromEntries(Object.keys(rows).map((key) => [key, lerp(rows[key], slots[key], k)]));
    css(m, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, borderRadius: `${box.r}px` });
    m.style.opacity = span(t, word('when') - 0.05, 0.2);
  };
});

export const coming = feature('linear-gradient(165deg, #d62f67, #ec4f84 50%, #ff8fb0)', 'en-7-club', (phone, { word }) => {
  const m = ring(phone, { x: 44, y: 1547, w: 1079, h: 332, r: 66 });
  return (t) => {
    m.style.opacity = span(t, word("who's") - 0.1, 0.2);
    m.style.transform = `scale(${1 + pulse(t, word('coming') - 0.1, 0.5) * 0.03})`;
  };
});

export const clash = feature('linear-gradient(165deg, #087f74, #0fa292 50%, #3fcbb6)', 'en-5-clash', (phone, { word }) => {
  const m = ring(phone, { x: 76, y: 1586, w: 1018, h: 118, r: 59 }, '#ff453a');
  return (t) => {
    const beat = 0.5 + 0.5 * Math.sin((t - word('clashes')) * 10);
    m.style.opacity = span(t, word('clashes') - 0.1, 0.2) * (0.6 + 0.4 * beat);
    m.style.boxShadow = `0 0 ${20 + beat * 40}px rgb(255 69 58 / 0.85)`;
  };
});
