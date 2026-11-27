// Small helpers every scene shares: easing, DOM building, the frame's size.

export const W = 1080;
export const H = 1920;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const outCubic = (x) => 1 - (1 - clamp(x)) ** 3;
export const outQuart = (x) => 1 - (1 - clamp(x)) ** 4;
export const inCubic = (x) => clamp(x) ** 3;
export const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
export const outBack = (x, c = 1.7) => { const p = clamp(x) - 1; return 1 + (c + 1) * p ** 3 + c * p ** 2; };
/** 0 before `from`, 1 after `from + length`, eased between. */
export const span = (t, from, length, ease = inOut) => ease((t - from) / length);
export const noise = (seed) => { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** A pulse that rises and falls once over `length` seconds from `at`. */
export const pulse = (t, at, length = 0.9) => {
  const x = (t - at) / length;
  return x < 0 || x > 1 ? 0 : Math.sin(Math.PI * x);
};

export const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
export const css = (node, styles) => { Object.assign(node.style, styles); return node; };

/** A full-frame gradient with two soft glows, behind a scene. */
export function backdrop(layer, gradient, glows = true) {
  const bg = css(el('div', 'bg'), { background: gradient });
  layer.append(bg);
  if (glows) {
    layer.append(
      css(el('div', 'glow'), { left: '-300px', top: '-260px', width: '900px', height: '900px', background: 'rgb(255 255 255 / 0.16)' }),
      css(el('div', 'glow'), { left: '560px', top: '1150px', width: '820px', height: '820px', background: 'rgb(255 255 255 / 0.12)' }),
    );
  }
  return bg;
}
