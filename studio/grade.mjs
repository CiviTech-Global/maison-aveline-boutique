import sharp from 'sharp';
const step = (x, lo, hi) => { const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
/** One grade for the whole house: red stays, everything else moves toward silver and black. */
export async function grade(input, { keep = .4, red: reds = 1, lift = 1 } = {}) {
  const { data, info: { width, height } } = await sharp(input).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i], g = data[i + 1], b = data[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo, y = .2126 * r + .7152 * g + .0722 * b;
    let hue = 0; if (c) hue = hi === r ? 60 * (((g - b) / c + 6) % 6) : hi === g ? 60 * ((b - r) / c + 2) : 60 * ((r - g) / c + 4);
    const off = Math.min(Math.abs(hue - 357), 360 - Math.abs(hue - 357)), red = (1 - step(off, 10, 24)) * step(c / Math.max(hi, 1), .5, .72) * reds, k = keep + (1.04 - keep) * red;
    for (let q = 0; q < 3; q++) { let v = (y + (data[i + q] - y) * k) / 255; if (q === 1) v *= 1 - .22 * red; if (lift !== 1) v = 1 - (1 - v) ** lift; v = v + .16 * v * (1 - v) * (2 * v - 1); data[i + q] = Math.max(0, Math.min(255, v * 255)); }
  }
  return sharp(data, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
