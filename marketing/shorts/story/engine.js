// Plays a short: each part follows the voice's timeline, comes in over the one
// before it, and the captions run on top. seek(t) lays out the frame at time t;
// a part can ask for a sound at a moment with cue(), which the mixer reads.
import { clamp, inOut, lerp, W, H } from './lib.js';
import { captionChunks, drawCaptions } from './captions.js';

const plain = (text) => text.toLowerCase().replace(/[^a-z0-9']/g, '');

function context(scenes, cues) {
  const words = scenes.flatMap((s) => s.words);
  return {
    start: scenes[0].start,
    end: scenes.at(-1).end,
    /** When `text` is said within this part, its `nth` time. */
    word(text, nth = 0) {
      const hits = words.filter((w) => plain(w.text) === text);
      if (!hits[nth]) throw new Error(`"${text}" is not said in ${scenes.map((s) => s.id).join(', ')}`);
      return hits[nth].start;
    },
    /** Plays `sound` at `at` seconds, `level` loud. */
    cue(sound, at, level = 1) { cues.push({ sound, at, level }); },
  };
}

const irisRadius = (enter, q) => lerp(enter.from, 1150, inOut(q));

/** Moves a part in over the one before it, and that one out, `q` of the way through. */
function transition(kind, q, incoming, outgoing, enter) {
  const e = inOut(q);
  const smear = Math.sin(Math.PI * clamp(q)) * 24;
  if (kind === 'iris') incoming.style.clipPath = `circle(${irisRadius(enter, q)}px at ${W / 2}px ${enter.y ?? H / 2}px)`;
  if (kind === 'push' || kind === 'rise') {
    const axis = kind === 'push' ? 'X' : 'Y';
    const size = kind === 'push' ? W : H;
    const blur = document.getElementById(kind === 'push' ? 'hblurDev' : 'lblurDev');
    blur.setAttribute('stdDeviation', kind === 'push' ? `${smear} 0` : `0 ${smear}`);
    const filter = smear > 0.5 ? `url(#${kind === 'push' ? 'hblur' : 'lblur'})` : '';
    incoming.style.transform = `translate${axis}(${(1 - e) * size}px)`;
    incoming.style.filter = filter;
    if (outgoing) {
      outgoing.style.transform = `translate${axis}(${-e * size}px)`;
      outgoing.style.filter = filter;
    }
  }
}

/**
 * `parts` lists the voice scenes each part spans and how it comes in: `over`
 * lays it on top, `iris` opens it from the middle (`lead` seconds before its
 * first word), `push` slides it in from the right and `rise` from below, taking
 * the part before with it. An `above` part stays over the ones after it; a
 * `light` one turns the captions dark as it opens. `load` gives the timeline and
 * whatever the parts are made with.
 */
export function play(parts, load) {
  run(parts, load).catch((error) => { window.failed = String(error.stack ?? error); });
}

async function run(specs, load) {
  const { timeline, extra } = await load();
  const byId = Object.fromEntries(timeline.scenes.map((s) => [s.id, s]));
  const stage = document.getElementById('stage');
  const cues = [];
  const parts = [];
  for (const spec of specs) {
    const ctx = context(spec.scenes.map((id) => byId[id]), cues);
    const layer = document.createElement('div');
    layer.className = 'layer';
    stage.append(layer);
    const enter = spec.enter ?? { kind: 'cut', length: 0 };
    if (spec.above) layer.style.zIndex = 1;
    parts.push({ ...ctx, enter, light: spec.light, from: ctx.start - (enter.lead ?? 0), layer, render: await spec.make(layer, ctx, extra) });
  }
  parts.forEach((p, i) => {
    const cover = parts.slice(i + 1).find((n) => n.enter.kind !== 'over');
    p.until = cover ? cover.from + cover.enter.length : Infinity;
  });
  const chunks = captionChunks(timeline.scenes);
  const captions = document.getElementById('captions');

  window.duration = timeline.duration;
  window.cues = cues;
  window.seek = (t) => {
    let dark = 0;
    parts.forEach((p) => {
      const visible = t >= p.from && t < p.until;
      p.layer.style.display = visible ? 'block' : 'none';
      if (!visible) return;
      Object.assign(p.layer.style, { transform: '', filter: '', clipPath: '' });
      p.render(t);
      const q = (t - p.from) / p.enter.length;
      const opening = q < 1 && p.enter.kind === 'iris' && { r: irisRadius(p.enter, q), x: W / 2, y: p.enter.y ?? H / 2 };
      if (p.light) dark = opening || 1;
      else if (dark === 1 && opening) dark = { ...opening, inverse: true };
    });
    parts.forEach((p, i) => {
      const q = (t - p.from) / p.enter.length;
      if (p.enter.length && q >= 0 && q < 1) transition(p.enter.kind, q, p.layer, parts[i - 1]?.layer, p.enter);
    });
    drawCaptions(captions, chunks, t, dark);
  };

  /** Waits until every picture on screen is decoded, so no frame shows an empty phone. */
  window.settle = () => Promise.all([...stage.querySelectorAll('.layer')]
    .filter((layer) => layer.style.display !== 'none')
    .flatMap((layer) => [...layer.querySelectorAll('img')])
    .filter((img) => img.getAttribute('src'))
    .map((img) => img.decode().catch(() => undefined)));

  await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => img.addEventListener('load', r, { once: true })))));
  await document.fonts.ready;
  window.seek(0);
  window.ready = true;
}
