'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { Product } from '@noire/shared';
import { motion } from '@/lib/motion';
import { Card } from './product';

// How big each piece hangs, and how far down the wall.
const HANG = [[25, 0], [17, 7], [21, 1], [30, -1], [18, 8], [23, 2], [17, 0], [27, 4]] as const;

/** New arrivals, hung along a white wall. With a mouse, scrolling down walks past them. By touch it's an ordinary sideways strip. */
export function Wall({ items }: { items: Product[] }) {
  const root = useRef<HTMLElement>(null), track = useRef<HTMLUListElement>(null), bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!, row = track.current!, wide = matchMedia('(min-width: 62rem) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (min-height: 40rem)'); let undo = () => {}, live = true;
    const start = () => {
      undo(); undo = () => {}; if (!wide.matches) return;
      void motion().then((gsap) => {
        if (!live || !wide.matches) return; el.classList.add('walks'); const far = () => row.scrollWidth - document.documentElement.clientWidth, fit = () => { el.style.height = `${far() + innerHeight}px`; }; fit();
        const t = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: .3, invalidateOnRefresh: true, onRefreshInit: fit } }); t.to(row, { x: () => -far(), duration: 1, ease: 'none' }, 0).fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none' }, 0);
        // Tabbing to a piece walks to it.
        const focus = (e: FocusEvent) => { const li = (e.target as HTMLElement).closest('li'); if (!li || !(e.target as HTMLElement).matches(':focus-visible')) return; const p = Math.min(1, Math.max(0, (li.offsetLeft - innerWidth * .3) / far())); scrollTo({ top: el.getBoundingClientRect().top + scrollY + p * far(), behavior: 'instant' }); };
        row.addEventListener('focusin', focus);
        undo = () => { row.removeEventListener('focusin', focus); t.scrollTrigger?.kill(); t.revert(); el.style.height = ''; el.classList.remove('walks'); };
      });
    };
    start(); wide.addEventListener('change', start);
    return () => { live = false; wide.removeEventListener('change', start); undo(); };
  }, []);
  return (
    <section className="hang light" ref={root}><div className="room">
      <div className="wrap hanghead"><h2 className="t1">New on the wall</h2><Link className="link" href="/new/">See all new arrivals</Link></div>
      <div className="hangscroll" tabIndex={0} role="group" aria-label="New arrivals"><ul className="hangtrack" ref={track}>{items.map((p, i) => { const [w, y] = HANG[i % HANG.length]!; return <li key={p.id} style={{ '--sz': `clamp(${w * .62}rem, ${w}vw, min(${w * 1.7}rem, ${w * 1.95}svh))`, '--dy': `${y}svh` } as React.CSSProperties}><Card p={p} sizes={`(min-width:62rem) ${w}vw, 60vw`} /></li>; })}</ul></div>
      <i className="hangbar" ref={bar} aria-hidden="true" />
    </div></section>
  );
}
