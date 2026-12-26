import { asset } from './media';

export const UPRIGHT = '(max-aspect-ratio: 9/10)';
export const reel = (upright: boolean, size: 's' | 'l') => asset(`/media/walk/${upright ? 't' : 'w'}-${size}.film`);
// Not ".bin": download managers take those out of the page's hands and leave it an empty reply.
/** The order frames are packed in (see studio/media.mjs): the two ends, then every sixteenth, then the gaps. */
export const order = (n: number) => { const o = new Set([0, n - 1]); for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += step) o.add(i); return [...o]; };

type Early = { url: string; res: Promise<Response> };
/** Runs while the page is still being read, long before the app starts, so that the film is on its way at once. */
export const HEADSTART = `(function(){try{var c=navigator.connection;if(matchMedia('(prefers-reduced-motion: reduce)').matches||(c&&c.saveData))return;var u=matchMedia('${UPRIGHT}').matches?'${reel(true, 's')}':'${reel(false, 's')}',r=fetch(u,{priority:'low'});r.catch(function(){});window.__film={url:u,res:r}}catch(e){}})()`;

/** Streams a packed film and hands over each frame as soon as its last byte is here. */
export async function stream(url: string, signal: AbortSignal, frame: (i: number, file: Blob, count: number) => void) {
  const w = window as { __film?: Early }, early = w.__film?.url === url ? w.__film.res : null; if (early) delete w.__film;
  const res = await (early ?? fetch(url, { signal, priority: 'low' })); if (res.status !== 200 || !res.body) throw new Error(`film: ${res.status}`);
  const reader = res.body.getReader(), quit = () => void reader.cancel().catch(() => {}); signal.addEventListener('abort', quit, { once: true });
  let buf = new Uint8Array(1 << 17), have = 0, at = 0, next = 0, sizes: Uint32Array | null = null, seq: number[] = [];
  for (;;) {
    const { done, value } = await reader.read(); if (done || signal.aborted) break;
    if (have + value.length > buf.length) { const more = new Uint8Array(Math.max(buf.length * 2, have + value.length)); more.set(buf.subarray(0, have)); buf = more; }
    buf.set(value, have); have += value.length;
    if (!sizes && have >= 4) { const n = new DataView(buf.buffer).getUint32(0, true); if (have >= 4 + 4 * n) { sizes = new Uint32Array(buf.slice(4, 4 + 4 * n).buffer); at = 4 + 4 * n; seq = order(n); } }
    while (sizes && next < sizes.length && have >= at + sizes[next]!) { frame(seq[next]!, new Blob([buf.slice(at, at + sizes[next]!)], { type: 'image/avif' }), sizes.length); at += sizes[next]!; next++; }
  }
  signal.removeEventListener('abort', quit); return !!sizes && next === sizes.length;
}
