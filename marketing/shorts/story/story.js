// The Syncday story short: its parts, in the order the voice tells them.
import { play } from './engine.js';
import { intro, meet } from './intro.js';
import { day } from './day.js';
import { family, free, coming, clash } from './groups.js';
import { theme } from './theme.js';
import { outro } from './outro.js';
import { SCREENS } from './phone.js';

const PARTS = [
  { scenes: ['chaos', 'mess', 'turn'], make: intro },
  { scenes: ['meet'], make: meet, enter: { kind: 'over', length: 0 }, above: true },
  { scenes: ['today', 'scroll'], make: day, enter: { kind: 'iris', lead: 0.56, length: 0.55, from: 150 } },
  { scenes: ['family'], make: family, enter: { kind: 'push', length: 0.5 } },
  { scenes: ['free'], make: free, enter: { kind: 'push', length: 0.42 } },
  { scenes: ['coming'], make: coming, enter: { kind: 'push', length: 0.42 } },
  { scenes: ['clash'], make: clash, enter: { kind: 'push', length: 0.42 } },
  { scenes: ['theme'], make: theme, enter: { kind: 'rise', length: 0.5 } },
  { scenes: ['end'], make: outro, enter: { kind: 'iris', lead: 0, length: 0.6, from: 0 }, light: true },
];

/** The filmed screens: the one nearest a scroll offset, or one look at an offset. */
function screensFrom(names) {
  const pad = (n) => String(Math.round(n)).padStart(4, '0');
  const offsets = (prefix) => names
    .map((n) => n.match(new RegExp(`^${prefix}-(\\d{4})\\.png$`)))
    .filter(Boolean).map((m) => Number(m[1])).sort((a, b) => a - b);
  const lists = {};
  return {
    nearest(prefix, offset) {
      const list = (lists[prefix] ??= offsets(prefix));
      const best = list.reduce((a, b) => (Math.abs(b - offset) < Math.abs(a - offset) ? b : a));
      return `${SCREENS}${prefix}-${pad(best)}.png`;
    },
    at: (prefix, offset, look) => `${SCREENS}${prefix}-${pad(offset)}-${look}.png`,
  };
}

const json = async (url) => (await fetch(url)).json();

play(PARTS, async () => ({ timeline: await json('out/timeline.json'), extra: screensFrom(await json('out/screens.json')) }));
