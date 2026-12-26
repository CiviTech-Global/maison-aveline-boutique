'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { Product } from '@noire/shared';
import { Card } from './product';

// How big each piece hangs, and how far down the wall.
const HANG = [[25, 0], [17, 7], [21, 1], [30, -1], [18, 8], [23, 2], [17, 0], [27, 4]] as const;

const size = (i: number) => { const w = HANG[i % HANG.length]![0]; return `clamp(${w * .62}rem, ${w}vw, min(${w * 1.7}rem, ${w * 1.95}svh))`; };

/**
 * New arrivals, hung along a white wall. With a mouse, scrolling down walks past them. By touch it's an ordinary sideways strip.
 * The stylesheet does the walking (`--p` runs from 0 to 1) and knows the wall's length from `--row`, so the page has its full height from the start.
 */
export function Wall({ items }: { items: Product[] }) {
  const root = useRef<HTMLElement>(null), track = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = root.current!, row = track.current!, walks = () => getComputedStyle(el).getPropertyValue('--walks').trim() === '1', way = () => el.offsetHeight - innerHeight;
    const step = () => { if (walks()) el.style.setProperty('--p', String(Math.min(1, Math.max(0, -el.getBoundingClientRect().top / way())))); };
    // Tabbing to a piece walks to it.
    const focus = (e: FocusEvent) => { const li = (e.target as HTMLElement).closest('li'); if (!li || !walks() || !(e.target as HTMLElement).matches(':focus-visible')) return; const p = Math.min(1, Math.max(0, (li.offsetLeft - innerWidth * .3) / (row.scrollWidth - innerWidth))); scrollTo({ top: el.getBoundingClientRect().top + scrollY + p * way(), behavior: 'instant' }); };
    const script = !CSS.supports('animation-timeline', 'view()'); if (script) { step(); addEventListener('scroll', step, { passive: true }); } row.addEventListener('focusin', focus);
    return () => { removeEventListener('scroll', step); row.removeEventListener('focusin', focus); };
  }, []);
  return (
    <section className="hang light" ref={root} style={{ '--row': `calc(${items.map((_, i) => size(i)).join(' + ')})`, '--n': items.length } as React.CSSProperties}><div className="room">
      <div className="wrap hanghead"><h2 className="t1">New on the wall</h2><Link className="link" href="/new/">See all new arrivals</Link></div>
      <div className="hangscroll" tabIndex={0} role="group" aria-label="New arrivals"><ul className="hangtrack" ref={track}>{items.map((p, i) => { const [w, y] = HANG[i % HANG.length]!; return <li key={p.id} style={{ '--sz': size(i), '--dy': `${y}svh` } as React.CSSProperties}><Card p={p} sizes={`(min-width:62rem) ${w}vw, 60vw`} /></li>; })}</ul></div>
      <i className="hangbar" aria-hidden="true" />
    </div></section>
  );
}
