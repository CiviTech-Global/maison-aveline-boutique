'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { reel, stream, UPRIGHT } from '@/lib/film';
import { asset } from '@/lib/media';
import { calm, savesData } from '@/lib/motion';
import thumbs from '@/lib/thumbs.json';
import { Slash } from './icons';

const FRAMES = { wide: 96, tall: 64 }, KEYS = { w: asset('/media/walk/w-keys.avif'), t: asset('/media/walk/t-keys.avif') };
/** How much closer the camera gets between one key frame and the next. */
const ZOOM = [1.04, 1.12, 1.25, 1.4, 1.5, 1.45, 1.15, 1.3, 1.45, 1];
const set = (name: string) => [640, 1200, 1900].map((w) => `${asset(`/media/e/${name}-${w}.avif`)} ${w}w`).join(', ');

/**
 * The walk through the name. It must answer the first turn of the wheel on any line, so it has two layers:
 * ten frames of the film in one small picture, which CSS alone zooms and fades through (`--t` is how far you have
 * walked), and over them the film itself, which takes over once enough of it is here to follow the scroll bar.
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
      stop(); const tall = upright.matches, count = tall ? FRAMES.tall : FRAMES.wide, quit = new AbortController();
      const files: (Blob | undefined)[] = [], sharp = new Set<number>(), open = new Map<number, { b?: ImageBitmap; sharp: boolean; busy: boolean }>();
      let at = walked() * (count - 1), asked = false, got = 0, raf = 0, missing = Math.ceil(count / 4);
      const seek = (i: number, dir: 1 | -1, has: (n: number) => boolean) => { for (; i >= 0 && i < count; i += dir) if (has(i)) return i; return -1; };
      const paint = (b: ImageBitmap, alpha: number) => { const k = Math.max(el.width / b.width, el.height / b.height), w = b.width * k, h = b.height * k; c.globalAlpha = alpha; c.drawImage(b, (el.width - w) / 2, (el.height - h) / 2, w, h); c.globalAlpha = 1; };
      const unpack = (i: number) => {
        const file = files[i], fine = sharp.has(i), had = open.get(i); if (!file || had?.busy || (had && had.sharp === fine)) return;
        const it = had ?? { sharp: fine, busy: true }; it.busy = true; open.set(i, it);
        void createImageBitmap(file).then((b) => { it.b?.close(); if (quit.signal.aborted || !open.has(i)) return b.close(); it.b = b; it.sharp = fine; it.busy = false; if (Math.abs(i - at) < 5 || !box.classList.contains('on')) draw(); }).catch(() => open.delete(i));
      };
      const draw = () => { if (asked) return; asked = true; requestAnimationFrame(() => {
        asked = false; if (quit.signal.aborted) return; const i = Math.floor(at + .001), there = (n: number) => !!files[n], ready = (n: number) => !!open.get(n)?.b;
        for (let d = 0; d < 7; d++) { unpack(seek(i + d, 1, there)); unpack(seek(i - d, -1, there)); }
        // Between two frames, or two that are here so far, the picture is a mix of both.
        const lo = seek(i, -1, ready), hi = seek(i + 1, 1, ready), a = lo < 0 ? hi : lo; if (a < 0) return;
        paint(open.get(a)!.b!, 1); if (lo >= 0 && hi > lo && at - lo > .02) paint(open.get(hi)!.b!, (at - lo) / (hi - lo)); if (missing <= 0) box.classList.add('on');          // with one frame in four the film is smoother than the pictures under it
        if (open.size > 26) for (const [n, o] of open) if (o.b && !o.busy && Math.abs(n - at) > 12) { o.b.close(); open.delete(n); }          // decoded frames are big, so only the ones nearby are kept
      }); };
      const size = () => { const k = Math.min(devicePixelRatio, 1.5); el.width = Math.round(el.clientWidth * k); el.height = Math.round(el.clientHeight * k); draw(); }, ro = new ResizeObserver(size); ro.observe(el); size();
      const near = (i: number) => { if (Math.abs(i - at) < 9) draw(); };
      const load = async () => {
        await stream(reel(tall, 's'), quit.signal, (i, file) => { files[i] ??= file; if (i % 4 === 0) missing--; box.style.setProperty('--got', String(++got / count)); near(i); });
        if (!quit.signal.aborted && await stream(reel(tall, 'l'), quit.signal, (i, file) => { files[i] = file; sharp.add(i); near(i); })) box.classList.add('full');
      };
      // The film follows the scroll bar a little late, like something with weight, and comes to rest on a whole frame.
      const follow = () => { const to = walked() * (count - 1), d = to - at; if (Math.abs(d) < .06) { at = Math.round(to); raf = 0; } else { at += d * .16; raf = requestAnimationFrame(follow); } draw(); }, moved = () => { raf ||= requestAnimationFrame(follow); }; addEventListener('scroll', moved, { passive: true });
      void load().catch(() => { /* the key frames carry the walk */ });
      stop = () => { quit.abort(); cancelAnimationFrame(raf); removeEventListener('scroll', moved); ro.disconnect(); box.classList.remove('on', 'full'); for (const o of open.values()) o.b?.close(); open.clear(); };
    };
    if (!gone) start(); upright.addEventListener('change', start);
    return () => { gone = true; unstep(); upright.removeEventListener('change', start); stop(); };
  }, []);
  return (
    <section className="flight" ref={root} style={{ '--wkeys': `url(${KEYS.w})`, '--tkeys': `url(${KEYS.t})`, '--wthumb': `url(${thumbs.w})`, '--tthumb': `url(${thumbs.t})` } as React.CSSProperties}><div className="stage" ref={stage} data-part="first">
      <picture className="cover"><source media={UPRIGHT} type="image/avif" srcSet={set('house-cover-tall')} sizes="100vw" /><source type="image/avif" srcSet={set('house-cover')} sizes="100vw" /><img src={asset('/media/e/house-cover.jpg')} alt="The word NOIRÉ built as five black towers on a wet floor. Red light comes through the O, and a veiled red figure waits by the R." width={1900} height={1069} fetchPriority="high" decoding="async" draggable={false} /></picture>
      {ZOOM.slice(1).map((z, k) => <i key={k} className="key" aria-hidden="true" style={{ '--k': k + 1, '--z': z } as React.CSSProperties} />)}
      <picture className="end"><source media={UPRIGHT} srcSet={asset('/media/walk/t063.webp')} /><img src={asset('/media/walk/w095.webp')} alt="" width={1600} height={900} loading="lazy" decoding="async" draggable={false} /></picture>
      <canvas ref={canvas} aria-hidden="true" />
      <h1 className="sr">NOIRÉ</h1>
      <div className="act first"><div><p className="tagline">Come in. It’s only dark from the outside.</p><Link className="btn red" href="/new/">Shop new arrivals</Link></div><p className="cue"><Slash />Scroll to walk through the O</p></div>
      <div className="act last"><div><h2 className="t0">Red Room</h2></div><div><p className="tagline">What to wear when the walls are louder than you.</p><Link className="btn" href="/collections/red-room/">See the collection</Link></div></div>
      <i className="loadline" aria-hidden="true" />
    </div></section>
  );
}
