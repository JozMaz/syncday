// Settings flung down to Appearance, then accent colours and themes tapped one
// after another; every look is the app's own, filmed in that colour or theme.
import { el, css, clamp, outCubic, backdrop } from './lib.js';
import { makePhone, touch, press } from './phone.js';

const APPEARANCE = 1230;
const DOT_Y = 1975;
const DOTS = { blue: 165, indigo: 305, purple: 445, pink: 585, red: 725, orange: 865, green: 1005 };
const CARD_Y = 1500;
const CARDS = { midnight: 495, paper: 765, forest: 1035 };
const LOOKS = {
  blue: ['#0a5fd6', '#1f7bff', '#5aa2ff'],
  purple: ['#6a2fb0', '#9a5ad6', '#c79af0'],
  pink: ['#b0306a', '#d65a95', '#f29ac0'],
  orange: ['#b8560f', '#e07b2a', '#f7b06b'],
  green: ['#2f7d3a', '#4f9e55', '#8fd08f'],
  midnight: ['#141a3d', '#2a2f6e', '#5b5fc7'],
  paper: ['#a5682a', '#d49a5a', '#f1d3a8'],
  forest: ['#1f5a35', '#3f7f4f', '#86b98a'],
};

export function theme(layer, { word }, screens) {
  const looks = el('div', 'layer');
  layer.append(looks);
  const bgs = Object.entries(LOOKS).map(([name, [a, b, c]]) => [name, backdrop(looks, `linear-gradient(165deg, ${a}, ${b} 55%, ${c})`, false)]);
  layer.append(css(el('div', 'glow'), { left: '-300px', top: '-260px', width: '900px', height: '900px', background: 'rgb(255 255 255 / 0.16)' }));
  const phone = makePhone({ statusFill: false });
  layer.append(phone.node);
  const blur = document.getElementById('vblurDev');

  const steps = [
    ['purple', word('with') - 0.05, DOTS.purple, DOT_Y],
    ['pink', word('own') - 0.1, DOTS.pink, DOT_Y],
    ['orange', word('colours') + 0.1, DOTS.orange, DOT_Y],
    ['green', word('and') - 0.12, DOTS.green, DOT_Y],
    ['midnight', word('themes') + 0.05, CARDS.midnight, CARD_Y],
    ['paper', word('themes') + 0.55, CARDS.paper, CARD_Y],
    ['forest', word('themes') + 1.05, CARDS.forest, CARD_Y],
  ];
  const fingers = steps.map(([, , x, y]) => touch(phone, x, y));
  const fling = word('make') + 0.2;
  const offset = (t) => APPEARANCE * outCubic(clamp((t - fling) / 0.95) ** 1.3);

  return (t) => {
    const o = offset(t);
    const done = steps.filter(([, at]) => t >= at + 0.08);
    const look = done.at(-1)?.[0];
    phone.show(look ? screens.at('settings', APPEARANCE, look) : screens.nearest('settings', o));
    const speed = Math.abs(offset(t + 1 / 60) - offset(t - 1 / 60)) * 3;
    phone.base.style.filter = speed > 6 ? 'url(#vblur)' : 'none';
    blur.setAttribute('stdDeviation', `0 ${Math.min(14, speed * 0.12)}`);
    steps.forEach(([, at], i) => press(fingers[i], t, at));
    const current = look ?? 'blue';
    const since = done.length ? t - done.at(-1)[1] : 9;
    bgs.forEach(([name, bg]) => {
      bg.style.opacity = name === current ? 1 : 0;
      bg.style.zIndex = name === current ? 1 : 0;
    });
    const previous = done.length > 1 ? done.at(-2)[0] : 'blue';
    if (done.length && since < 0.35) {
      const keep = bgs.find(([name]) => name === previous)[1];
      keep.style.opacity = 1;
      keep.style.zIndex = 0;
      bgs.find(([name]) => name === current)[1].style.opacity = clamp(since / 0.35);
    }
  };
}
