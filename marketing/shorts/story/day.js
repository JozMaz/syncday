// Today, filmed on the phone point by point: the Now card, then a real scroll to
// the habits, Focus opened from the Now card, and a fling down the afternoon.
import { el, css, clamp, inOut, outCubic, outQuart, inCubic, outBack, span, backdrop } from './lib.js';
import { makePhone, ring, touch, press, sheetCutout, SCREENS } from './phone.js';

const HABITS = 390;
const AFTERNOON = 1680;

export async function day(layer, { word, start }, screens) {
  backdrop(layer, 'linear-gradient(165deg, #0a5fd6, #1f7bff 55%, #5aa2ff)');
  const phone = makePhone({ statusFill: false });
  layer.append(phone.node);
  const backing = css(el('div', 'sheet-backing'), { opacity: 0 });
  const sheet = await sheetCutout(`${SCREENS}focus-now.png`);
  sheet.className = 'sheet';
  const now = ring(phone, { x: 34, y: 1146, w: 1102, h: 968, r: 74 });
  const next = ring(phone, { x: 70, y: 1990, w: 430, h: 92, r: 46 });
  const finger = touch(phone, 160, 426);
  phone.space.append(backing, sheet);
  const blur = document.getElementById('vblurDev');

  const drag = word('plans') + 0.35;
  const tap = word('focus') - 0.32;
  const up = tap + 0.12;
  const down = word('all') - 0.2;
  const fling = down + 0.3;
  const offset = (t) => {
    if (t < fling) return HABITS * inOut((t - drag) / 0.75);
    return HABITS + (AFTERNOON - HABITS) * outCubic(clamp((t - fling) / 1.05) ** 1.35);
  };

  return (t) => {
    const rise = outBack((t - start) / 0.65, 1.2);
    phone.node.style.transform = `perspective(2400px) translateY(${(1 - rise) * 1300}px) rotateX(${(1 - outCubic((t - start) / 0.75)) * 24}deg)`;

    const o = offset(t);
    phone.show(screens.nearest('today', o));
    const speed = Math.abs(offset(t + 1 / 60) - offset(t - 1 / 60)) * 3;
    phone.base.style.filter = speed > 6 ? 'url(#vblur)' : 'none';
    blur.setAttribute('stdDeviation', `0 ${Math.min(14, speed * 0.12)}`);

    now.style.opacity = span(t, word("what's") - 0.1, 0.2) * (1 - span(t, word('and') - 0.05, 0.2));
    next.style.opacity = span(t, word('next') - 0.3, 0.2) * (1 - span(t, drag - 0.05, 0.2));
    press(finger, t, tap);

    const shown = outQuart((t - up) / 0.45) - inCubic((t - down) / 0.32);
    sheet.style.transform = `translateY(${(1 - shown) * 2532}px)`;
    backing.style.opacity = shown;
  };
}
