// Steps short.html through time in headless Chrome and saves every frame as a
// JPEG (out/frames), or only the moments in AT=1.0,4.5 (out/preview).
// CUES names a file for the sounds the page asks for (window.cues).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9333;
const FPS = Number(process.env.FPS ?? 30);
const URL_ = process.env.PAGE ?? 'http://127.0.0.1:5193/marketing/shorts/short.html';
const only = process.env.AT ? process.env.AT.split(',').map(Number) : null;
const profile = fs.mkdtempSync(path.join(process.env.PROFILE_DIR ?? os.tmpdir(), 'chrome-'));

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1080,1920', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await wait(200);
  target = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json()).then((list) => list.find((t) => t.type === 'page')).catch(() => null);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id;
  pending.set(n, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evaluate = async (expression, awaitPromise = false) =>
  (await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true })).result.value;

await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: URL_ });
for (let i = 0; i < 100 && !(await evaluate('window.ready === true').catch(() => false)); i++) await wait(200);
const failed = await evaluate('window.failed ?? null');
if (failed) {
  chrome.kill();
  throw new Error(`the page failed: ${failed}`);
}
const duration = await evaluate('window.duration');

async function frame(t, file) {
  await evaluate(`seek(${t})`);
  await evaluate('window.settle ? window.settle() : null', true);
  await evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))', true);
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
}

const dir = only ? 'out/preview' : 'out/frames';
if (process.env.CUES) fs.writeFileSync(process.env.CUES, JSON.stringify(await evaluate('window.cues ?? []'), null, 1));
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const times = only ?? Array.from({ length: Math.ceil(duration * FPS) }, (_, i) => i / FPS);
for (const [i, t] of times.entries()) {
  await frame(t, only ? `${dir}/t-${t.toFixed(2)}.jpg` : `${dir}/f${String(i).padStart(5, '0')}.jpg`);
  if (!only && i % 150 === 0) console.log(`frame ${i}/${times.length}`);
}
console.log(`${times.length} frames, ${duration.toFixed(2)} s`);
ws.close();
await new Promise((r) => { chrome.once('exit', r); chrome.kill(); });
fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
