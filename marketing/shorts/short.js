// Every frame is a pure function of time: seek(t) lays the whole short out for
// that moment, so capture.mjs can step through it frame by frame.

const SHOTS = '../../apps/ios/scripts/store-screenshots/captures/';
const IN = 0.4;
const OUT = 0.22;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outCubic = (x) => 1 - (1 - clamp(x)) ** 3;
const outBack = (x) => { const c = 1.6; const p = clamp(x) - 1; return 1 + (c + 1) * p ** 3 + c * p ** 2; };
const inCubic = (x) => clamp(x) ** 3;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const words = (text) => text.split(' ').map((w, i, all) => `<span class="word">${w}${i < all.length - 1 ? ' ' : ''}</span>`).join('');

function phone(shot) {
  const p = el('figure', 'phone');
  const screen = el('div', 'screen');
  const img = el('img', 'shot');
  img.src = `${SHOTS}${shot}.png`;
  const status = el('div', 'status');
  img.addEventListener('load', () => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const [r, g, b] = ctx.getImageData(img.naturalWidth / 2, 12, 1, 1).data;
    status.style.backgroundColor = `rgb(${r} ${g} ${b})`;
  });
  screen.append(img, status);
  p.append(screen);
  return p;
}

/** One scene's layer, and how it moves at local time u of its duration d. */
function build(scene) {
  const layer = el('div', 'layer');
  const bg = el('div', 'bg');
  bg.style.background = scene.bg ?? '#f5f7fb';
  layer.append(bg);

  if (scene.type === 'hook') {
    const box = el('div', 'layer hook');
    const line = el('div', scene.big ? 'big' : 'mid', scene.big ?? words(scene.mid));
    box.append(line);
    let mark;
    if (scene.mark) { mark = el('div', 'mid'); mark.innerHTML = `<span class="mark">${scene.mark}</span>`; box.append(mark); }
    layer.append(box);
    return [layer, (u, d) => {
      const enter = outCubic(u / IN);
      line.style.transform = `scale(${1.35 - 0.35 * enter}) translateY(${(1 - enter) * 40}px)`;
      line.style.filter = `blur(${(1 - enter) * 18}px)`;
      line.style.opacity = enter;
      if (mark) {
        const m = outBack((u - 0.25) / 0.4);
        mark.style.transform = `translateY(${(1 - m) * 60}px)`;
        mark.style.opacity = clamp((u - 0.25) / 0.2);
        mark.firstChild.style.setProperty('--sweep', outCubic((u - 0.55) / 0.5));
      }
      return exitOf(u, d);
    }];
  }

  if (scene.type === 'end') {
    const box = el('div', 'layer end');
    const icon = el('img', 'icon'); icon.src = 'app-icon.svg';
    const name = el('div', 'name', 'Syncday');
    const tag = el('div', 'tag', 'Your day, in sync.');
    const badge = el('img', 'badge'); badge.src = 'badge-en.svg';
    box.append(icon, name, tag, badge);
    layer.append(box);
    return [layer, (u) => {
      icon.style.transform = `scale(${outBack(u / 0.5)})`;
      [name, tag, badge].forEach((node, i) => {
        const k = outCubic((u - 0.25 - i * 0.18) / 0.4);
        node.style.opacity = k;
        node.style.transform = `translateY(${(1 - k) * 50}px)`;
      });
      return { opacity: clamp(u / 0.2), x: 0 };
    }];
  }

  const glowA = el('div', 'glow'); Object.assign(glowA.style, { left: '-260px', top: '-200px', width: '820px', height: '820px', background: 'rgb(255 255 255 / 0.18)' });
  const glowB = el('div', 'glow'); Object.assign(glowB.style, { left: '620px', top: '1100px', width: '760px', height: '760px', background: 'rgb(255 255 255 / 0.14)' });
  layer.append(glowA, glowB);

  const copy = el('div', 'copy');
  const kicker = el('div', 'kicker', scene.kicker);
  const headline = el('div', 'headline', words(scene.headline));
  copy.append(kicker, headline);
  layer.append(copy);
  const headWords = [...headline.children];

  const phones = (scene.shots ?? [scene.shot]).map(phone);
  const fan = scene.type === 'fan';
  const holder = el('div', fan ? 'layer fan' : 'layer');
  holder.append(...phones);
  layer.append(holder);

  let callout;
  if (scene.callout) {
    callout = el('div', 'callout', `<span class="dot"></span>${scene.callout}`);
    callout.firstChild.style.background = scene.dot;
    Object.assign(callout.style, { left: `${scene.callX}px`, top: `${scene.callY}px` });
    layer.append(callout);
  }

  return [layer, (u, d) => {
    kicker.style.opacity = clamp(u / 0.2);
    kicker.style.transform = `translateY(${(1 - outCubic(u / 0.3)) * -30}px)`;
    headWords.forEach((w, i) => {
      const k = outCubic((u - 0.06 - i * 0.06) / 0.32);
      w.style.opacity = k;
      w.style.transform = `translateY(${(1 - k) * 70}px)`;
      w.style.filter = `blur(${(1 - k) * 10}px)`;
    });
    phones.forEach((p, i) => {
      const k = outBack((u - 0.05 - i * 0.08) / 0.55);
      const drift = (u / d) * 18;
      if (fan) {
        const spread = [-1, 0, 1][i];
        p.style.transform = `translate(${spread * 300 * k}px, ${(1 - k) * 900 + Math.abs(spread) * 70}px) rotate(${spread * 9 * k}deg)`;
        p.style.zIndex = spread === 0 ? 3 : 1;
      } else {
        p.style.transform = `translateY(${(1 - k) * 1000 - drift}px) rotate(${(1 - k) * -6}deg)`;
      }
    });
    if (callout) {
      const k = outBack((u - 0.55) / 0.4);
      callout.style.opacity = clamp((u - 0.55) / 0.12);
      callout.style.transform = `scale(${0.6 + 0.4 * k}) translateY(${(1 - k) * 40}px)`;
    }
    return exitOf(u, d);
  }];
}

/** The last moments of a scene whip it off to the left as the next one lands. */
function exitOf(u, d) {
  const k = inCubic((u - (d - OUT)) / OUT);
  return { opacity: 1 - k * 0.6, x: -k * 260 };
}

async function main() {
  const scenes = await (await fetch('scenes.json')).json();
  const timings = await (await fetch('out/timings.json')).json();
  const stage = document.getElementById('stage');
  let start = 0;
  const parts = scenes.map((scene) => {
    const [node, render] = build(scene);
    stage.appendChild(node);
    const part = { start, duration: timings[scene.id].duration, render, node };
    start += part.duration;
    return part;
  });
  window.duration = start;

  window.seek = (t) => {
    parts.forEach((part, i) => {
      const u = t - part.start;
      const visible = u >= 0 && u < part.duration + (i === parts.length - 1 ? 1e9 : 0);
      part.node.style.display = visible ? 'block' : 'none';
      if (!visible) return;
      const { opacity, x } = part.render(u, part.duration);
      part.node.style.opacity = opacity;
      part.node.style.transform = `translateX(${x}px)`;
    });
    document.getElementById('progress').style.width = `${clamp(t / start) * 100}%`;
  };

  await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => img.addEventListener('load', r, { once: true })))));
  await document.fonts.ready;
  window.seek(0);
  window.ready = true;
}

main();
