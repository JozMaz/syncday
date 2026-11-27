// The end card: icon, name, line and the App Store badge, which nods as it is named.
import { el, clamp, outBack, outCubic, pulse } from './lib.js';

export const outro = endCard('Your day, in sync.');

export function endCard(tag) {
  return (layer, part) => card(layer, part, tag);
}

function card(layer, { word, start }, tag) {
  layer.classList.add('end');
  const stack = el('div', 'stack', `<img class="app" src="../app-icon.svg"><div class="name">Syncday</div><div class="tag">${tag}</div><img class="badge" src="../badge-en.svg"><div class="url">getsyncday.com</div>`);
  layer.append(stack);
  const parts = [...stack.children];
  const from = start + 0.3;
  return (t) => {
    parts.forEach((p, i) => {
      const at = from + i * 0.14;
      const k = i === 0 ? outBack((t - at) / 0.5) : outCubic((t - at) / 0.45);
      p.style.opacity = clamp((t - at) / 0.2);
      const nod = i === 3 ? 1 + pulse(t, word('app') - 0.1, 0.6) * 0.08 : 1;
      p.style.transform = i === 0 ? `scale(${k})` : `translateY(${(1 - k) * 50}px) scale(${nod})`;
    });
  };
}
