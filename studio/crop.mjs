import { join } from 'node:path';
import sharp from 'sharp';
const RATIO = 4 / 3;
/** Cuts one 3:4 picture out of a photograph. */
export async function crop(dir, { file, crop: c, at }) {
  const src = join(dir, `${file}.jpg`), { width: W, height: H } = await sharp(src).metadata();
  let w = c ? c[2] * W : Math.min(W, H / RATIO), h = w * RATIO; const [x, y] = c ?? at;
  const left = Math.round(Math.min(Math.max(0, x * W - w / 2), Math.max(0, W - w)));
  if (h > H) { h = H; w = H / RATIO; }
  return sharp(src).extract({ left: Math.min(left, Math.floor(W - w)), top: Math.round(Math.min(Math.max(0, y * H - h / 2), H - h)), width: Math.floor(w), height: Math.floor(h) });
}
