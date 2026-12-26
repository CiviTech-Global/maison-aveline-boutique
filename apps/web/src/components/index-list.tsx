'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { calm } from '@/lib/motion';
import { Pic } from './product';

export interface Entry { href: string; name: string; note: string; picture: string }
/** Every department as one huge word. A picture follows the pointer, and trails behind it a little. */
export function IndexList({ items }: { items: Entry[] }) {
  const [at, setAt] = useState<number | null>(null), [seen, setSeen] = useState(false), pic = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pic.current!; if (!matchMedia('(hover: hover) and (min-width: 62rem)').matches) return; let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, raf = 0; const quiet = calm();
    const step = () => { const k = quiet ? 1 : .13; cx += (x - cx) * k; cy += (y - cy) * k; el.style.transform = `translate(${cx - el.offsetWidth / 2}px, ${cy - el.offsetHeight / 2}px) skewX(${quiet ? 0 : Math.max(-9, Math.min(9, (cx - x) * .05))}deg)`; raf = Math.abs(x - cx) + Math.abs(y - cy) > .3 ? requestAnimationFrame(step) : 0; };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(step); }; addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
  return <nav className="index" aria-label="Departments">
    <ul onPointerLeave={() => setAt(null)}>{items.map((x, i) => <li key={x.href}><Link href={x.href} onPointerEnter={() => { setAt(i); setSeen(true); }}><span>{x.name}</span><span className="small">{x.note}</span><span className="inline"><Pic name={x.picture} alt="" sizes="24vw" /></span></Link></li>)}</ul>
    <div className={`follow${at === null ? '' : ' on'}`} ref={pic} aria-hidden="true">{seen && items.map((x, i) => <div key={x.href} style={{ position: 'absolute', inset: 0, opacity: i === at ? 1 : 0, transition: 'opacity .25s' }}><Pic name={x.picture} alt="" sizes="22vw" eager /></div>)}</div>
  </nav>;
}
