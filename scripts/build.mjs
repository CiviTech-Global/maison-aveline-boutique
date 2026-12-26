// Builds the storefront. "full" talks to the API on the same origin; "pages" is the browse-only copy for GitHub Pages.
import { spawn } from 'node:child_process';
const TARGETS = {
  full: { OUT_DIR: 'dist-full', API_URL: process.env.API_URL ?? '/api', SITE_URL: process.env.SITE_URL ?? 'http://localhost:8787' },
  pages: { OUT_DIR: 'dist-pages', API_URL: process.env.API_URL ?? '', BASE_PATH: process.env.BASE_PATH ?? '/maison-aveline-boutique', SITE_URL: process.env.SITE_URL ?? 'https://civitech-global.github.io/maison-aveline-boutique' },
};
const names = process.argv.slice(2).filter((n) => TARGETS[n]);
if (!names.length) throw new Error('Usage: node scripts/build.mjs full|pages [...]');
// One after the other: two Next builds in one folder overwrite each other's generated types.
for (const n of names) {
  const code = await new Promise((done) => spawn('npm run build -w @noire/web', { shell: true, stdio: 'inherit', env: { ...process.env, ...TARGETS[n] } }).on('exit', done));
  if (code) process.exit(code);
}
