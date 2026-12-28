// The awake reel's cover: the red 03:00, the hook as a headline, and the
// panicked face among its worries, inside the middle 3:4 the profile grid shows.
import { el, backdrop } from '../story/lib.js';
import { NIGHT, THOUGHTS, thought, mood, alarm, stamp, place } from './thoughts.js';

const SPOTS = [[330, 1010, -6], [790, 1120, 6], [300, 1450, 4], [780, 1590, -4]];

export function draw(stage) {
  const layer = el('div', 'layer');
  backdrop(layer, NIGHT, false);
  const red = el('div', 'vignette');
  red.style.opacity = 0.6;
  const clock = alarm('03:00');
  place(clock, 540, 390);
  const title = el('div', 'cover-title', 'Your brain<br>at <span>3 AM</span>');
  title.style.top = '540px';
  const panic = mood('😱');
  place(panic, 540, 1290, 0, 0.9);
  const cards = THOUGHTS.map((t, i) => {
    const card = thought(t);
    place(card, ...SPOTS[i]);
    return card;
  });
  cards[3].append(stamp('OVERDUE'));
  layer.append(red, clock, title, panic, ...cards);
  stage.append(layer);
}
