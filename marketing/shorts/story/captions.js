// The spoken words on screen a few at a time, broken where a reader would
// pause, with the word being said lit.
import { clamp, outBack } from './lib.js';

const BREAKS = {
  chaos: 'Do you ever feel | like your day just... | happens to you?',
  mess: "Practice moved. | Dinner's at six. | And somebody | forgot the milk.",
  turn: 'What if your | whole day just... | made sense?',
  meet: 'Meet Syncday.',
  today: "Your day, | in simple blocks. | See what's on now, | and what's next.",
  scroll: 'Plans, habits | and focus, | all in one place.',
  family: 'Share it with | the people who matter. | Your family, | your team, | your club.',
  free: "See when | everyone's free.",
  coming: "Know who's coming.",
  clash: 'And catch clashes | before they happen.',
  theme: 'Make it yours, | with your own | colours and themes.',
  end: 'Syncday. | Your day, in sync. | Get it free | on the App Store.',
};
const LAST_FOR = 1.3;

export function captionChunks(scenes) {
  const chunks = scenes.flatMap((scene) => {
    const sizes = (scene.caption ?? BREAKS[scene.id]).split('|').map((part) => part.trim().split(/\s+/).length);
    if (sizes.reduce((a, b) => a + b, 0) !== scene.words.length) throw new Error(`caption breaks for ${scene.id} do not match its words`);
    let at = 0;
    return sizes.map((n) => scene.words.slice(at, (at += n)));
  });
  return chunks.map((words, i) => ({
    words,
    from: i === 0 ? -1 : words[0].start - 0.06,
    to: chunks[i + 1] ? chunks[i + 1][0].start - 0.06 : words.at(-1).end + LAST_FOR,
  }));
}

/**
 * `dark` says how much of the frame behind the captions is light: 0 none, 1 all,
 * or a circle `{ r, x, y }` growing over them, inside which they turn dark
 * (light, if the circle is `inverse`: a dark scene opening over a light one).
 */
export function drawCaptions(node, chunks, t, dark) {
  const chunk = chunks.find((c) => t >= c.from && t < c.to);
  if (!chunk) { node.innerHTML = ''; return; }
  const words = chunk.words.map((w) => `<span class="w${t >= w.start - 0.03 ? ' lit' : ''}">${w.text}</span>`).join(' ');
  const looks = dark === 1 ? ['dark'] : dark ? (dark.inverse ? ['dark', ''] : ['', 'dark']) : [''];
  node.innerHTML = looks.map((look) => `<div class="chunk ${look}">${words}</div>`).join('');
  const k = outBack((t - chunk.from) / 0.25);
  const leave = clamp((t - (chunk.to - 0.25)) / 0.25) * (chunk === chunks.at(-1) ? 1 : 0);
  for (const c of node.children) {
    c.style.transform = `translateY(${(1 - k) * 30}px) scale(${0.94 + 0.06 * k})`;
    c.style.opacity = clamp((t - chunk.from) / 0.08) * (1 - leave);
  }
  if (looks.length === 2) {
    const at = `${dark.x - node.offsetLeft}px ${dark.y - node.offsetTop}px`;
    node.children[0].style.maskImage = `radial-gradient(circle ${dark.r}px at ${at}, transparent 99.9%, #000 100%)`;
    node.children[1].style.clipPath = `circle(${dark.r}px at ${at})`;
  }
}
