// Turns the character times of the take into scene starts and word times:
// out/timeline.json, which the page and the mixer read. Runs on the script in
// the current folder; a scene's `show` puts words on screen as something else
// ("three forty-seven" as "3:47"), and its `caption` says where captions break.
// ALIGNMENT reads another take's times (a tightened one), TAIL sets the hold after the last word.
import fs from 'node:fs';

const TAIL = Number(process.env.TAIL ?? 2.2);
const script = JSON.parse(fs.readFileSync('script.json', 'utf8'));
const { text, alignment } = JSON.parse(fs.readFileSync(process.env.ALIGNMENT ?? 'out/alignment.json', 'utf8'));
const chars = alignment.characters;
const starts = alignment.character_start_times_seconds;
const ends = alignment.character_end_times_seconds;
if (chars.join('') !== text) throw new Error('alignment does not match the script');

const spoken = (i) => !inTag[i] && /\S/.test(chars[i]);
const inTag = [];
let depth = 0;
chars.forEach((c, i) => { if (c === '[') depth++; inTag[i] = depth > 0; if (c === ']') depth--; });

const words = [];
let current = null;
chars.forEach((c, i) => {
  if (spoken(i)) {
    current ??= { text: '', start: starts[i], end: ends[i], at: i };
    current.text += c;
    current.end = ends[i];
  } else if (current) { words.push(current); current = null; }
});
if (current) words.push(current);

function shown(said, show = {}) {
  for (const [spoken, text] of Object.entries(show)) {
    const n = spoken.split(' ').length;
    const at = said.findIndex((_, i) => said.slice(i, i + n).map((w) => w.text).join(' ') === spoken);
    if (at < 0) throw new Error(`"${spoken}" is not said`);
    said.splice(at, n, { ...said[at], text, end: said[at + n - 1].end });
  }
  return said;
}

let offset = 0;
const scenes = script.map((s) => {
  const from = offset;
  offset += s.say.length + 1;
  const own = shown(words.filter((w) => w.at >= from && w.at < offset), s.show);
  return {
    id: s.id, voiceStart: own[0].start, voiceEnd: own.at(-1).end, ...(s.caption && { caption: s.caption }),
    words: own.map((w) => ({ text: w.text, start: w.start, end: w.end })),
  };
});
scenes.forEach((s, i) => { s.start = i === 0 ? 0 : Math.max(0, s.voiceStart - 0.12); });
scenes.forEach((s, i) => { s.end = i < scenes.length - 1 ? scenes[i + 1].start : s.voiceEnd + TAIL; });
const duration = scenes.at(-1).end;
fs.writeFileSync('out/timeline.json', JSON.stringify({ duration, scenes }, null, 1));
for (const s of scenes) console.log(`${s.id.padEnd(7)} ${s.start.toFixed(2)}–${s.end.toFixed(2)}  (${(s.end - s.start).toFixed(2)}s)  ${s.words.map((w) => w.text).join(' ')}`);
console.log('duration', duration.toFixed(2));
