// Gives every exported page a Content-Security-Policy that runs only its own
// inline scripts, by hash. Next.js inlines the page's data as scripts that
// change with every build, so the hashes are taken from the build itself.
// The policy goes in a meta tag first thing in <head>: a header holding every
// page's hashes would outgrow what Cloudflare Pages allows in one line, and
// the browser enforces this together with the header policy in _headers.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = new URL('../out/', import.meta.url).pathname;
const inlineScript = /<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/gi;

const htmlFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });

let pages = 0;
for (const file of htmlFiles(out)) {
  const html = readFileSync(file, 'utf8');
  const hashes = new Set();
  for (const [, attributes, body] of html.matchAll(inlineScript)) {
    if (/type=["']?application\/ld\+json/i.test(attributes)) continue;
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  const policy = `script-src 'self' ${[...hashes].join(' ')}; object-src 'none'; base-uri 'none'`;
  const head = html.indexOf('<head>');
  if (head === -1) throw new Error(`No <head> in ${file}`);
  const at = head + '<head>'.length;
  const tag = `<meta http-equiv="Content-Security-Policy" content="${policy}"/>`;
  writeFileSync(file, html.slice(0, at) + tag + html.slice(at));
  pages += 1;
}
console.log(`CSP: hashed the inline scripts of ${pages} pages`);
