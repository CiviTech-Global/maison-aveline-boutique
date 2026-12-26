// Locks each exported page to its own scripts: hashes every inline script and writes a Content-Security-Policy into the page.
// Works on any static host, because it needs no response headers.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..', process.env.OUT_DIR || 'out');
// Next names its navigation files "__next.a.b.txt", but on Windows writes "__next.a/b.txt". Put them where the browser looks.
for (const f of readdirSync(root, { recursive: true }).filter((f) => /[\\/]?__next\.[^\\/]+[\\/].*\.txt$/.test(f))) {
  const path = join(root, f), folder = path.slice(0, path.search(/[\\/]__next\./));
  renameSync(path, join(folder, relative(folder, path).replaceAll(/[\\/]/g, '.')));
}
for (const f of readdirSync(root, { recursive: true }).filter((f) => /(^|[\\/])__next\.[^\\/]+$/.test(f))) if (statSync(join(root, f)).isDirectory()) rmSync(join(root, f), { recursive: true });

const api = /^https?:/.test(process.env.API_URL ?? '') ? ` ${new URL(process.env.API_URL).origin}` : '';
let n = 0;
for (const f of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const path = join(root, f), html = readFileSync(path, 'utf8');
  const hashes = new Set([...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`));
  const csp = [`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(' ')}`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self'`, `connect-src 'self' blob:${api}`, `worker-src 'self' blob:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`].join('; ');
  if (html.includes('http-equiv="Content-Security-Policy"')) continue;
  writeFileSync(path, html.replace(/<head>/, `<head><meta http-equiv="Content-Security-Policy" content="${csp}">`)); n++;
}
console.log(`Content-Security-Policy written to ${n} pages`);
