// One ElevenLabs take for the whole script (Liam, eleven_v3), with the time of
// every character, so scenes and captions follow the voice. Cached in out/:
// runs again only with FORCE=1, as each run spends credits. SPEED (0.7 to 1.2)
// makes the delivery slower or faster; STABILITY (0 creative, 0.5 natural, 1
// robust) trades how much the tags move the voice for how steady it stays.
import fs from 'node:fs';

const VOICE = process.env.VOICE_ID ?? 'TX3LPaxmHKxFdv7VOQHJ';
const MODEL = process.env.MODEL ?? 'eleven_v3';
const SPEED = process.env.SPEED ? Number(process.env.SPEED) : undefined;
const STABILITY = Number(process.env.STABILITY ?? 0.4);
const key = fs.readFileSync(new URL('../../../keys/elevenlabs.txt', import.meta.url), 'utf8').trim();
const script = JSON.parse(fs.readFileSync('script.json', 'utf8'));
const text = script.map((s) => s.say).join(' ');

if (fs.existsSync('out/voice.mp3') && !process.env.FORCE) {
  console.log('out/voice.mp3 is there already; FORCE=1 makes a new take');
  process.exit(0);
}
console.log(`asking for ${text.length} characters`);
const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
  method: 'POST',
  headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
  body: JSON.stringify({ text, model_id: MODEL, voice_settings: { stability: STABILITY, similarity_boost: 0.8, ...(SPEED && { speed: SPEED }) } }),
});
if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
const body = await res.json();
fs.writeFileSync('out/voice.mp3', Buffer.from(body.audio_base64, 'base64'));
fs.writeFileSync('out/alignment.json', JSON.stringify({ text, alignment: body.alignment }));
console.log('saved out/voice.mp3, ends at', body.alignment.character_end_times_seconds.at(-1), 's');
