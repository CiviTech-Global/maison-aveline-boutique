'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, type ReactNode } from 'react';
import { productById, type Product } from '@noire/shared';
import { MAX_COMPARE, set, useStore } from '@/lib/store';
import { Icon } from './icons';
import { Card } from './product';

/** A row that scrolls sideways by touch, wheel, keyboard or its two buttons. */
export function Rail({ title, items, more }: { title: ReactNode; items: Product[]; more?: [string, string] }) {
  const ref = useRef<HTMLUListElement>(null), go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <section className="section rail">
      <div className="wrap railhead"><h2 className="t2">{title}</h2>{more && <Link className="link" href={more[0]}>{more[1]}</Link>}<div className="railnav"><button type="button" className="icon" aria-label="Scroll back" onClick={() => go(-1)}><Icon name="left" /></button><button type="button" className="icon" aria-label="Scroll on" onClick={() => go(1)}><Icon name="right" /></button></div></div>
      <ul className="track-x" ref={ref} tabIndex={0} aria-label="Scrollable list of pieces">{items.map((p) => <li key={p.id}><Card p={p} sizes="(min-width:62rem) 22vw, 62vw" /></li>)}</ul>
    </section>
  );
}
export function Recent({ except }: { except: string }) {
  const ids = useStore((s) => s.recent).filter((id) => id !== except).slice(0, 8);
  return ids.length > 1 ? <Rail title="Seen before" items={ids.map((id) => productById(id)!)} /> : null;
}
export function Wishlist() {
  const ids = useStore((s) => s.wishlist), ready = useStore((s) => s.ready);
  if (!ready) return <div className="wrap grid">{[1, 2, 3, 4].map((n) => <div key={n} className="bone" style={{ aspectRatio: '3/4' }} />)}</div>;
  if (!ids.length) return <div className="wrap"><div className="empty"><p className="t3">Nothing saved yet.</p><p className="quiet">Tap the heart on anything you want to come back to.</p><Link className="btn" href="/new/">See what’s new</Link></div></div>;
  return <div className="wrap grid">{ids.map((id) => <Card key={id} p={productById(id)!} morph />)}</div>;
}

/** Follows along at the bottom of the shop while there is something to compare. */
export function Tray() {
  const ids = useStore((s) => s.compare), path = usePathname();
  if (!ids.length || /\/(compare|checkout|order|account|admin)\//.test(path)) return null;
  return <aside className="tray" aria-label="Compare"><span className="num">{ids.length} of {MAX_COMPARE}</span><button type="button" className="link small" onClick={() => set({ compare: [] })}>Clear</button><Link className="btn" href="/compare/">Compare</Link></aside>;
}
