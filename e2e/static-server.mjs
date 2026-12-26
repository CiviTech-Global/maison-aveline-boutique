// Behaves like GitHub Pages: a folder under a base path, with its own 404 page and nothing else.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
const [root, base, port] = process.argv.slice(2);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.txt': 'text/plain', '.xml': 'application/xml' };
createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let f = path.startsWith(base) ? normalize(join(root, path.slice(base.length))) : '';
  if (f && existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  const ok = f.startsWith(normalize(root)) && existsSync(f); if (!ok) f = join(root, '404.html');
  r.writeHead(ok ? 200 : 404, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream' }); createReadStream(f).pipe(r);
}).listen(Number(port));
