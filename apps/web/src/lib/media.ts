import type { Product } from '@noire/shared';
import SIZES from './pictures.json';

export const BASE = process.env.NEXT_PUBLIC_BASE ?? '';
export const asset = (path: string) => `${BASE}${path}`;

/** Product pictures are always 3:4. Editorial ones keep their own shape. Both come from studio/media.mjs. */
export function picture(key: string) {
  const size = (SIZES as unknown as Record<string, [number, number]>)[key], dir = size ? 'e' : 'p', widths = size ? [640, 1200, 1900] : [400, 800, 1350];
  return { avif: widths.map((w) => `${asset(`/media/${dir}/${key}-${w}.avif`)} ${w}w`).join(', '), fallback: asset(`/media/${dir}/${key}.jpg`), width: size?.[0] ?? 1200, height: size?.[1] ?? 1600 };
}
export const finishOf = (p: Product, id: string) => p.finishes.find((f) => f.id === id) ?? p.finishes[0]!;
