'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { asset } from '@/lib/media';
import { calm, savesData } from '@/lib/motion';
import { Slash } from './icons';

const WIDE = { mark: 'w', count: 96 }, TALL = { mark: 't', count: 64 }, UPRIGHT = '(max-aspect-ratio: 9/10)';
const set = (name: string) => [640, 1200, 1900].map((w) => `${asset(`/media/e/${name}-${w}.avif`)} ${w}w`).join(', ');

/**
 * The walk through the name. It must answer the first turn of the wheel on any line, so it has two layers:
 * three pictures that CSS pushes through the O (`--t` is how far you have walked), and over them the rendered
 * film, which fades in once enough frames are here to follow the scroll bar.
 */
export function Flight() {
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const flight = root.current!, box = stage.current!, el = canvas.current!, c = el.getContext('2d', { alpha: false });
    if (calm() || !c) return;
    const css = CSS.supports('animation-timeline', 'view()'), walked = () => { const r = flight.getBoundingClientRect(), way = r.height - box.clientHeight; return way > 0 ? Math.min(1, Math.max(0, -r.top / way)) : 0; };
    const step = () => { const t = walked(); if (!css) box.style.setProperty('--t', String(t)); box.dataset.part = t < .12 ? 'first' : t > .88 ? 'last' : 'mid'; };
    step(); addEventListener('scroll', step, { passive: true }); const unstep = () => removeEventListener('scroll', step);
    if (savesData()) return unstep;
    let gone = false, stop = () => {}; const upright = matchMedia(UPRIGHT);
    const start = () => {
      stop(); const film = upright.matches ? TALL : WIDE, files: (Blob | undefined)[] = [], open = new Map<number, ImageBitmap | 'wait'>(), quit = new AbortController(); let at = walked() * (film.count - 1), asked = false, got = 0, raf = 0, missing = Math.ceil(film.count / 4);
      // Every sixteenth frame comes first, then the gaps, so an early scroll already works, only less smoothly.
      const order: number[] = []; for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < film.count; i += step) if (!order.includes(i)) order.push(i); if (!order.includes(film.count - 1)) order.push(film.count - 1); order.splice(1, 0, ...order.splice(order.indexOf(film.count - 1), 1));
      const nearest = (i: number, has: (n: number) => boolean) => { for (let d = 0; d < film.count; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; };
      const paint = (b: ImageBitmap, alpha: number) => { const k = Math.max(el.width / b.width, el.height / b.height), w = b.width * k, h = b.height * k; c.globalAlpha = alpha; c.drawImage(b, (el.width - w) / 2, (el.height - h) / 2, w, h); };
      const unpack = (i: number) => { if (i < 0 || !files[i] || open.has(i)) return; open.set(i, 'wait'); void createImageBitmap(files[i]).then((b) => { if (quit.signal.aborted) return b.close(); open.set(i, b); if (Math.abs(i - at) < 5 || !box.classList.contains('on')) draw(); }).catch(() => open.delete(i)); };
      const draw = () => { if (asked) return; asked = true; requestAnimationFrame(() => {
        asked = false; if (quit.signal.aborted) return; const i = Math.floor(at), mix = at - i;
        for (let d = 0; d < 7; d++) { unpack(nearest(Math.min(film.count - 1, i + d), (n) => !!files[n])); unpack(nearest(Math.max(0, i - d), (n) => !!files[n])); }
        const ready = (n: number) => open.get(n) instanceof ImageBitmap, a = nearest(i, ready); if (a < 0) return;
        paint(open.get(a) as ImageBitmap, 1); if (a === i && mix > .02 && ready(i + 1)) paint(open.get(i + 1) as ImageBitmap, mix); c.globalAlpha = 1; if (missing <= 0) box.classList.add('on');          // with one frame in four the film is smoother than the pictures under it
        if (open.size > 26) for (const [n, b] of open) if (b instanceof ImageBitmap && Math.abs(n - at) > 12) { b.close(); open.delete(n); }          // decoded frames are big, so only the ones nearby are kept
      }); };
      const size = () => { const k = Math.min(devicePixelRatio, 1.5); el.width = Math.round(el.clientWidth * k); el.height = Math.round(el.clientHeight * k); draw(); }, ro = new ResizeObserver(size); ro.observe(el); size();
      const fetchAll = async () => { const q = [...order]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length && !quit.signal.aborted) { const i = q.shift()!; try { const r = await fetch(asset(`/media/walk/${film.mark}${String(i).padStart(3, '0')}.webp`), { signal: quit.signal, priority: 'low' }); if (r.ok) { files[i] = await r.blob(); if (i % 4 === 0) missing--; box.style.setProperty('--got', String(++got / film.count)); if (Math.abs(i - at) < 9) draw(); } } catch { /* a missing frame is skipped */ } } })); if (!quit.signal.aborted) box.classList.add('full'); };
      // The film follows the scroll bar a little late, like something with weight, and comes to rest on a whole frame.
      const follow = () => { const to = walked() * (film.count - 1), d = to - at; if (Math.abs(d) < .06) { at = Math.round(to); raf = 0; } else { at += d * .16; raf = requestAnimationFrame(follow); } draw(); }, moved = () => { raf ||= requestAnimationFrame(follow); }; addEventListener('scroll', moved, { passive: true });
      // The opening picture comes first, then the film.
      const cover = box.querySelector('img')!, go = () => void fetchAll(); if (cover.complete) go(); else for (const e of ['load', 'error']) cover.addEventListener(e, go, { once: true, signal: quit.signal });
      stop = () => { quit.abort(); cancelAnimationFrame(raf); removeEventListener('scroll', moved); ro.disconnect(); box.classList.remove('on', 'full'); for (const b of open.values()) if (b instanceof ImageBitmap) b.close(); };
    };
    if (!gone) start(); upright.addEventListener('change', start);
    return () => { gone = true; unstep(); upright.removeEventListener('change', start); stop(); };
  }, []);
  return (
    <section className="flight" ref={root}><div className="stage" ref={stage} data-part="first">
      <picture className="cover"><source media={UPRIGHT} type="image/avif" srcSet={set('house-cover-tall')} sizes="100vw" /><source type="image/avif" srcSet={set('house-cover')} sizes="100vw" /><img src={asset('/media/e/house-cover.jpg')} alt="The word NOIRÉ built as five black towers on a wet floor. Red light comes through the O, and a veiled red figure waits by the R." width={1900} height={1069} fetchPriority="high" decoding="async" draggable={false} /></picture>
      {[['mid', 'w068', 't045'], ['end', 'w095', 't063']].map(([name, wide, tall]) => <picture key={name} className={`room ${name}`}><source media={UPRIGHT} srcSet={asset(`/media/walk/${tall}.webp`)} /><img src={asset(`/media/walk/${wide}.webp`)} alt="" width={1600} height={900} loading="lazy" decoding="async" draggable={false} /></picture>)}
      <canvas ref={canvas} aria-hidden="true" />
      <h1 className="sr">NOIRÉ</h1>
      <div className="act first"><div><p className="tagline">Come in. It’s only dark from the outside.</p><Link className="btn red" href="/new/">Shop new arrivals</Link></div><p className="cue"><Slash />Scroll to walk through the O</p></div>
      <div className="act last"><div><h2 className="t0">Red Room</h2></div><div><p className="tagline">What to wear when the walls are louder than you.</p><Link className="btn" href="/collections/red-room/">See the collection</Link></div></div>
      <i className="loadline" aria-hidden="true" />
    </div></section>
  );
}
