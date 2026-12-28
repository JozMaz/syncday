// The lost reel's cover: the question as a headline over the crammed day, its
// red line of now, a red "?" and a dizzy face, inside the middle 3:4 the
// profile grid shows.
import { el, backdrop } from '../story/lib.js';
import { mood, place } from './thoughts.js';
import { DUSK, NOW_Y, messyDay } from './calendar.js';

const SCALE = 0.9;
const CENTRE = [540, 1150];

export function draw(stage) {
  const layer = el('div', 'layer');
  backdrop(layer, DUSK, false);
  const red = el('div', 'vignette');
  red.style.opacity = 0.45;
  const title = el('div', 'cover-title', 'Where should I be<br><span>right now?</span>');
  title.style.top = '290px';
  const { card, now, time } = messyDay();
  place(card, ...CENTRE, -2, SCALE);
  now.style.transform = 'scaleX(1)';
  [now, time].forEach((n) => (n.style.opacity = 1));
  const question = el('div', 'lost-q', '?');
  place(question, 830, CENTRE[1] - 550 * SCALE + NOW_Y * SCALE - 10, 10, 0.72);
  const dizzy = mood('😵‍💫');
  place(dizzy, 225, 1520, -8, 0.8);
  layer.append(red, title, card, question, dizzy);
  stage.append(layer);
}
