// The later reel's cover: 23:00 in red, the hook as a headline and the list
// with four plans undone, all inside the middle 3:4 the profile grid shows.
import { el, backdrop } from '../story/lib.js';
import { todo, tick } from './later.js';

export function draw(stage) {
  const layer = el('div', 'layer');
  backdrop(layer, 'radial-gradient(130% 90% at 50% 25%, #27314f, #0b0e19 60%, #05060b)', false);
  const red = el('div', 'vignette');
  red.style.opacity = 0.6;
  const clock = el('div', 'bigclock', '23:00');
  Object.assign(clock.style, { top: '290px', fontSize: '200px', color: '#ff453a', textShadow: '0 0 60px rgb(255 69 58 / 0.7)' });
  const title = el('div', 'cover-title', 'You planned 5.<br>You <span>did 1.</span>');
  const { card, rows } = todo();
  card.style.transform = 'translateY(860px)';
  rows.forEach((row, i) => {
    if (i === 2) return tick(row, 1);
    row.querySelector('.label').style.color = '#ff453a';
    row.querySelector('.tick').style.borderColor = '#ff453a';
  });
  layer.append(red, clock, title, card);
  stage.append(layer);
}
