// Speaks every scene's line with macOS `say` (VOICE, RATE) and times the scenes
// to the speech: out/voice/<id>.aiff and out/timings.json.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const VOICE = process.env.VOICE ?? 'Samantha';
const RATE = process.env.RATE ?? '190';
const LEAD = 0.12;
const TAIL = 0.28;

const scenes = JSON.parse(fs.readFileSync('scenes.json', 'utf8'));
fs.mkdirSync('out/voice', { recursive: true });
const timings = {};
for (const scene of scenes) {
  const file = `out/voice/${scene.id}.aiff`;
  if (!process.env.KEEP_VOICE) execFileSync('say', ['-v', VOICE, '-r', RATE, '-o', file, scene.say]);
  const info = execFileSync('afinfo', [file], { encoding: 'utf8' });
  const speech = Number(/estimated duration: ([\d.]+)/.exec(info)[1]);
  const duration = Math.max(scene.min ?? 2.2, LEAD + speech + TAIL) + (scene.hold ?? 0);
  timings[scene.id] = { duration: Math.round(duration * 30) / 30, speech, offset: LEAD };
}
fs.writeFileSync('out/timings.json', JSON.stringify(timings, null, 2));
const total = Object.values(timings).reduce((sum, t) => sum + t.duration, 0);
console.log(Object.entries(timings).map(([id, t]) => `${id} ${t.duration.toFixed(2)}s`).join(' | '), `| total ${total.toFixed(1)}s`);
