'use client';
import Link from 'next/link';
import { useState, ViewTransition } from 'react';
import { isNew, money, skuOf, type Product } from '@noire/shared';
import { finishOf, picture } from '@/lib/media';
import { inStock, fromPrice } from '@/lib/browse';
import { stockIn, toggleCompare, toggleWish, useStore } from '@/lib/store';
import { Icon, Stars } from './icons';

/** Any picture on the site, by name. */
export function Pic({ name, alt, sizes, eager, className }: { name: string; alt: string; sizes: string; eager?: boolean; className?: string }) {
  const s = picture(name);
  return <picture><source type="image/avif" srcSet={s.avif} sizes={sizes} /><img className={className} src={s.fallback} alt={alt} width={s.width} height={s.height} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" draggable={false} /></picture>;
}
export const shotAlt = (p: Product, finish: string, i: number) => { const f = finishOf(p, finish); return `${p.name}${p.finishes.length > 1 ? ` in ${f.name.toLowerCase()}` : ''}, ${f.shots[i]!.view}`; };
export function Shot({ p, finish, i = 0, sizes, eager, decorative, className }: { p: Product; finish: string; i?: number; sizes: string; eager?: boolean; decorative?: boolean; className?: string }) {
  return <Pic name={finishOf(p, finish).shots[i]!.key} alt={decorative ? '' : shotAlt(p, finish, i)} sizes={sizes} eager={eager} className={className} />;
}

export const defaultSku = (p: Product) => skuOf(p.id, p.finishes[0]!.id, p.options[0]!.id);
export function useFrom(p: Product) {
  const live = useStore((s) => s.live);
  return { now: fromPrice(p, live), soldOut: !!live && !inStock(p, live), rating: live?.ratings[p.id], opens: live?.drops[p.id] };
}
export const useStock = (sku: string) => useStore((s) => stockIn(s.live, sku));

export function Fav({ p }: { p: Product }) {
  const on = useStore((s) => s.wishlist.includes(p.id));
  return <button type="button" className="icon fav" aria-pressed={on} aria-label={`Save ${p.name} to wishlist`} onClick={() => toggleWish(p.id)}><Icon name="heart" /></button>;
}

export function CompareButton({ p }: { p: Product }) {
  const on = useStore((s) => s.compare.includes(p.id));
  return <button type="button" className="icon cmp" aria-pressed={on} aria-label={`Compare ${p.name}`} onClick={() => toggleCompare(p.id)}><Icon name="versus" /></button>;
}
/** What to say about a piece in two words. */
export const standing = (p: Product, soldOut: boolean, opens?: string) => (opens ? `Opens ${new Date(opens).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` : soldOut ? 'Sold out' : p.drop ? 'Drop' : p.limited ? 'Limited edition' : isNew(p) ? 'New' : null);

/** `morph` lets the picture grow into the product page. Use it once per product on a page. */
export function Card({ p, morph, eager, big, sizes = '(min-width:62rem) 24vw, 50vw' }: { p: Product; morph?: boolean; eager?: boolean; big?: boolean; sizes?: string }) {
  const [finish, setFinish] = useState(p.finishes[0]!.id), { now, soldOut, rating, opens } = useFrom(p), second = finishOf(p, finish).shots.length > 1;
  const href = `/shop/${p.id}/${finish === p.finishes[0]!.id ? '' : `?finish=${finish}`}`;
  const plate = <div className="plate"><Shot key={`${finish}a`} p={p} finish={finish} sizes={sizes} eager={eager} className="first" />{second && <Shot key={`${finish}b`} p={p} finish={finish} i={1} sizes={sizes} decorative className="second" />}</div>;
  return (
    <article className={`card${big ? ' big' : ''}`} data-id={p.id}>
      <div className="over"><Fav p={p} /><CompareButton p={p} /></div>
      {morph ? <ViewTransition name={`photo-${p.id}`} share="auto" default="none">{plate}</ViewTransition> : plate}
      <div className="info">
        <h3><Link href={href}>{p.name}</Link></h3><span className="price num">{money(now)}</span>
        <p className="small quiet">{standing(p, soldOut, opens) ?? finishOf(p, finish).name}{rating && <> <Stars value={rating[0]} /></>}</p>
        {p.finishes.length > 1 && <div className="dots">{p.finishes.map((f) => <button key={f.id} type="button" className="dot" style={{ '--c': f.swatch } as React.CSSProperties} aria-label={`Show ${p.name} in ${f.name}`} aria-pressed={f.id === finish} onClick={() => setFinish(f.id)}><i /></button>)}</div>}
      </div>
    </article>
  );
}
