// Turns photographs and studio renders into what the site serves: 3:4 product pictures, editorial pictures, the walk and compressed models.
//   node studio/media.mjs            only what changed since last time
//   node studio/media.mjs --force    everything
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { crop } from './crop.mjs';
import { grade } from './grade.mjs';
import { EDITORIAL, FIX, PRODUCT } from './photos.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, 'out'), CACHE = join(HERE, '.cache/photos'), WEB = join(HERE, '../apps/web'), MEDIA = join(WEB, 'public/media');
const SOURCES = JSON.parse(readFileSync(join(HERE, 'photos.json'), 'utf8')), force = process.argv.includes('--force');
const stale = (src, dst) => force || !existsSync(dst) || statSync(dst).mtimeMs < statSync(src).mtimeMs;
const pool = async (jobs, n) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await q.shift()(); })); };
for (const d of [CACHE, join(MEDIA, 'p'), join(MEDIA, 'e'), join(MEDIA, 'walk'), join(WEB, 'public/3d')]) mkdirSync(d, { recursive: true });

// Photographs are not kept in the repository. Fetch any that are missing.
await pool(Object.entries(SOURCES).filter(([k]) => !existsSync(join(CACHE, `${k}.jpg`))).map(([k, s]) => async () => {
  const r = await fetch(s.url); if (!r.ok) throw new Error(`${k}: ${r.status} from ${s.url}`); writeFileSync(join(CACHE, `${k}.jpg`), Buffer.from(await r.arrayBuffer()));
}), 2);

const jobs = [];
const save = (name, dir, widths, fallback, open) => async () => {
  const img = await open();
  await Promise.all(widths.map((w) => sharp(img).resize(w, null, { withoutEnlargement: true }).avif({ quality: 54, effort: 3 }).toFile(join(MEDIA, dir, `${name}-${w}.avif`))));
  await sharp(img).resize(fallback, null, { withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toFile(join(MEDIA, dir, `${name}.jpg`));   // last: its date marks the set as finished
};
const P = [400, 800, 1350], E = [640, 1200, 1900];
for (const [name, spec] of Object.entries(PRODUCT)) if (stale(join(CACHE, `${spec.file}.jpg`), join(MEDIA, 'p', `${name}.jpg`))) jobs.push(save(name, 'p', P, 800, async () => grade(await (await crop(CACHE, spec)).resize(1350, null, { withoutEnlargement: true }).toBuffer(), FIX[spec.file])));
for (const [name, file] of Object.entries(EDITORIAL)) { const src = join(CACHE, `${file}.jpg`); if (stale(src, join(MEDIA, 'e', `${name}.jpg`))) jobs.push(save(name, 'e', E, 1200, async () => grade(await sharp(src).resize(1900, null, { withoutEnlargement: true }).toBuffer(), FIX[file]))); }

// Renders. Pieces are 3:4 and named like product pictures; "scene-" and "house-" ones keep their shape.
const renders = existsSync(OUT) ? readdirSync(OUT).filter((f) => f.endsWith('.png') && !f.startsWith('preview-')) : [];
for (const f of renders) { const wide = /^(scene|house)-/.test(f), name = f.slice(0, -4).replace(/^scene-/, ''), src = join(OUT, f), dir = wide ? 'e' : 'p'; if (stale(src, join(MEDIA, dir, `${name}.jpg`))) jobs.push(save(name, dir, wide ? E : P, wide ? 1200 : 800, async () => sharp(src).toBuffer())); }

// The walk: every frame of both versions, light enough to be fetched while the first one is being looked at.
for (const [from, to, q] of [['walk', 'w', 74], ['walk-tall', 't', 72]]) { const d = join(OUT, from); if (existsSync(d)) for (const f of readdirSync(d).filter((f) => /^\d+\.png$/.test(f))) { const dst = join(MEDIA, 'walk', `${to}${f.slice(0, -4)}.webp`); if (stale(join(d, f), dst)) jobs.push(() => sharp(join(d, f)).webp({ quality: q, effort: 4 }).toFile(dst)); } }
if (existsSync(join(OUT, 'house-cover.png')) && stale(join(OUT, 'house-cover.png'), join(WEB, 'public/share.jpg'))) jobs.push(() => sharp(join(OUT, 'house-cover.png')).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 84, mozjpeg: true }).toFile(join(WEB, 'public/share.jpg')));

// 3D: weld, quantise and pack
const glb = join(OUT, 'glb'), models = existsSync(glb) ? readdirSync(glb).filter((f) => stale(join(glb, f), join(WEB, 'public/3d', f))) : [];
if (models.length) {
  const [{ NodeIO }, { ALL_EXTENSIONS }, { dedup, meshopt, prune, weld }, { MeshoptDecoder, MeshoptEncoder }] = await Promise.all([import('@gltf-transform/core'), import('@gltf-transform/extensions'), import('@gltf-transform/functions'), import('meshoptimizer')]);
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  for (const f of models) jobs.push(async () => { const d = await io.read(join(glb, f)); await d.transform(dedup(), weld(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(join(WEB, 'public/3d', f), d); });
}
await pool(jobs, 3);

// The size of every editorial picture, so pages can reserve the space, and the credits page.
const sizes = {};
for (const f of readdirSync(join(MEDIA, 'e')).filter((f) => f.endsWith('.jpg'))) { const m = await sharp(join(MEDIA, 'e', f)).metadata(); sizes[f.slice(0, -4)] = [m.width, m.height]; }
writeFileSync(join(WEB, 'src/lib/pictures.json'), JSON.stringify(sizes) + '\n');
const used = new Set([...Object.values(PRODUCT).map((s) => s.file), ...Object.values(EDITORIAL)]), title = (s) => s.replace(/[-_]+/g, ' ').trim().replace(/(^| )\p{L}/gu, (c) => c.toUpperCase());
const people = [...new Map(Object.entries(SOURCES).filter(([k]) => used.has(k)).map(([, s]) => [s.by, { by: title(s.by), page: s.page }])).values()].sort((a, b) => a.by.localeCompare(b.by));
writeFileSync(join(WEB, 'src/lib/credits.json'), JSON.stringify(people) + '\n');
for (const k of used) if (!SOURCES[k]) throw new Error(`No source recorded for ${k}`);
console.log(`${jobs.length} jobs done`);
