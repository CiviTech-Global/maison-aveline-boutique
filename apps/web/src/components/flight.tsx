'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { asset } from '@/lib/media';
import { calm, motion, thrifty } from '@/lib/motion';
import { Slash } from './icons';

const WIDE = { mark: 'w', count: 96 }, TALL = { mark: 't', count: 64 }, UPRIGHT = '(max-aspect-ratio: 9/10)';
const set = (name: string) => [640, 1200, 1900].map((w) => `${asset(`/media/e/${name}-${w}.avif`)} ${w}w`).join(', ');

/** The walk through the name: rendered frames, scrubbed by the scroll bar. The first frame is an ordinary picture, and it's all anyone needs. */
export function Flight() {
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const box = stage.current!, el = canvas.current!, c = el.getContext('2d', { alpha: false });
    if (calm() || !c) return;
    if (thrifty()) { root.current!.classList.add('still'); return; }
    let gone = false, stop = () => {}; const upright = matchMedia(UPRIGHT);
    const start = () => {
      stop(); const film = upright.matches ? TALL : WIDE, files: (Blob | undefined)[] = [], open = new Map<number, ImageBitmap | 'wait'>(), quit = new AbortController(); let at = 0, asked = false, got = 0, rest: ReturnType<typeof setTimeout> | undefined;
      // Every sixteenth frame comes first, then the gaps, so an early scroll already works, only less smoothly.
      const order: number[] = []; for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < film.count; i += step) if (!order.includes(i)) order.push(i); if (!order.includes(film.count - 1)) order.push(film.count - 1); order.splice(1, 0, ...order.splice(order.indexOf(film.count - 1), 1));
      const nearest = (i: number, has: (n: number) => boolean) => { for (let d = 0; d < film.count; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; };
      const paint = (b: ImageBitmap, alpha: number) => { const k = Math.max(el.width / b.width, el.height / b.height), w = b.width * k, h = b.height * k; c.globalAlpha = alpha; c.drawImage(b, (el.width - w) / 2, (el.height - h) / 2, w, h); };
      const unpack = (i: number) => { if (i < 0 || !files[i] || open.has(i)) return; open.set(i, 'wait'); void createImageBitmap(files[i]).then((b) => { if (quit.signal.aborted) return b.close(); open.set(i, b); if (Math.abs(i - at) < 3 || !box.classList.contains('on')) draw(); }).catch(() => open.delete(i)); };
      const draw = () => { if (asked) return; asked = true; requestAnimationFrame(() => {
        asked = false; if (quit.signal.aborted) return; const i = Math.floor(at), mix = at - i;
        for (let d = 0; d < 7; d++) { unpack(nearest(Math.min(film.count - 1, i + d), (n) => !!files[n])); unpack(nearest(Math.max(0, i - d), (n) => !!files[n])); }
        const ready = (n: number) => open.get(n) instanceof ImageBitmap, a = nearest(i, ready); if (a < 0) return;
        paint(open.get(a) as ImageBitmap, 1); if (a === i && mix > .02 && ready(i + 1)) paint(open.get(i + 1) as ImageBitmap, mix); c.globalAlpha = 1; box.classList.add('on');
        if (open.size > 26) for (const [n, b] of open) if (b instanceof ImageBitmap && Math.abs(n - at) > 12) { b.close(); open.delete(n); }          // decoded frames are big, so only the ones nearby are kept
      }); };
      const size = () => { const k = Math.min(devicePixelRatio, 1.5); el.width = Math.round(el.clientWidth * k); el.height = Math.round(el.clientHeight * k); draw(); }, ro = new ResizeObserver(size); ro.observe(el); size();
      const fetchAll = async () => { const q = [...order]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length && !quit.signal.aborted) { const i = q.shift()!; try { const r = await fetch(asset(`/media/walk/${film.mark}${String(i).padStart(3, '0')}.webp`), { signal: quit.signal, priority: 'low' }); if (r.ok) { files[i] = await r.blob(); box.style.setProperty('--got', String(++got / film.count)); if (Math.abs(i - at) < 9) draw(); } } catch { /* a missing frame is skipped */ } } })); if (!quit.signal.aborted) box.classList.add('full'); };
      let timeline: { kill(): void } | undefined;
      void motion().then((gsap) => {
        if (quit.signal.aborted) return; const s = { f: 0 };
        const t = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: .45 } });
        t.to(s, { f: film.count - 1, duration: 1, ease: 'none', onUpdate: () => { at = s.f; draw(); clearTimeout(rest); rest = setTimeout(() => { at = Math.round(at); draw(); }, 90); } }, 0).to(box.querySelector('.act.first'), { autoAlpha: 0, y: -40, duration: .1, ease: 'none' }, .02).to(box, { '--shade': 0, duration: .12, ease: 'none' }, .04)
          .to(box, { '--shade': 1, duration: .08, ease: 'none' }, .86).fromTo(box.querySelector('.act.last'), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: .08, ease: 'power2.out' }, .88);
        timeline = { kill: () => { t.scrollTrigger?.kill(); t.revert(); } };
      });
      // The page comes first. The film starts loading when everything else has.
      const go = () => void fetchAll(); if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true, signal: quit.signal });
      stop = () => { quit.abort(); clearTimeout(rest); ro.disconnect(); timeline?.kill(); box.classList.remove('on', 'full'); for (const b of open.values()) if (b instanceof ImageBitmap) b.close(); };
    };
    if (!gone) start(); upright.addEventListener('change', start);
    return () => { gone = true; upright.removeEventListener('change', start); stop(); };
  }, []);
  return (
    <section className="flight" ref={root}><div className="stage" ref={stage}>
      <picture><source media={UPRIGHT} type="image/avif" srcSet={set('house-cover-tall')} sizes="100vw" /><source type="image/avif" srcSet={set('house-cover')} sizes="100vw" /><img src={asset('/media/e/house-cover.jpg')} alt="The word NOIRÉ built as five black towers on a wet floor. Red light comes through the O, and a veiled red figure waits by the R." width={1900} height={1069} fetchPriority="high" decoding="async" draggable={false} /></picture>
      <canvas ref={canvas} aria-hidden="true" />
      <h1 className="sr">NOIRÉ</h1>
      <div className="act first"><div><p className="tagline">Come in. It’s only dark from the outside.</p><Link className="btn red" href="/new/">Shop new arrivals</Link></div><p className="cue"><Slash />Scroll to walk through the O</p></div>
      <div className="act last"><div><h2 className="t0">Red Room</h2></div><div><p className="tagline">What to wear when the walls are louder than you.</p><Link className="btn" href="/collections/red-room/">See the collection</Link></div></div>
      <i className="loadline" aria-hidden="true" />
    </div></section>
  );
}
