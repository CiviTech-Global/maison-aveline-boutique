'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Fragment, startTransition, useLayoutEffect, useMemo, useOptimistic, useRef, useState } from 'react';
import { CATEGORIES, COLLECTIONS, EDITS, products, type Tone } from '@noire/shared';
import { hasApi } from '@/lib/api';
import { browse, MATERIALS, NO_FILTERS, readFilters, TONES, writeFilters, type Filters } from '@/lib/browse';
import { useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Icon } from './icons';
import { Card, Pic } from './product';

const BANDS: [string, number | null, number | null][] = [['Under €500', null, 499], ['€500 to €1,000', 500, 1000], ['€1,000 to €2,000', 1001, 2000], ['Over €2,000', 2001, null]];
const SWATCH: Record<Tone, string> = { Black: '#0b0b0c', Crimson: '#c8001e', White: '#ffffff', Silver: '#b9bcc1', Graphite: '#4a4c52', Burgundy: '#4d0a18', Brown: '#4a3527', Green: '#33402f' };
type Patch = Partial<Filters>;

/** Cards glide from where they were to where they are now. Runs outside React and can be interrupted at any point. */
function useGlide(order: string) {
  const ref = useRef<HTMLDivElement>(null), was = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const kids = [...(ref.current?.children ?? [])] as HTMLElement[], now = new Map(kids.map((k) => [k.dataset.id!, k.getBoundingClientRect()]));
    if (was.current.size && !matchMedia('(prefers-reduced-motion: reduce)').matches) for (const k of kids) {
      const a = was.current.get(k.dataset.id!), b = now.get(k.dataset.id!)!;
      if (!a) k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });
      else if (a.left !== b.left || a.top !== b.top) k.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 560, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    return () => { was.current = new Map([...(ref.current?.children ?? [])].map((k) => [(k as HTMLElement).dataset.id!, k.getBoundingClientRect()])); };
  }, [order]);
  return ref;
}

export function Listing({ edit }: { edit?: string }) { return <Catalogue f={readFilters(new URLSearchParams(useSearchParams()))} edit={edit} />; }
/** What the static page shows before the address bar has been read. */
export const Unfiltered = ({ edit }: { edit?: string }) => <Catalogue f={NO_FILTERS} edit={edit} />;

function Catalogue({ f: address, edit: id }: { f: Filters; edit?: string }) {
  // Controls answer at once. The address bar, which is the real state, follows.
  const [f, setF] = useOptimistic(address), edit = EDITS.find((e) => e.id === id), live = useStore((s) => s.live), [sheet, setSheet] = useState(false);
  const key = JSON.stringify(f), list = useMemo(() => browse(f, live, edit?.has), [key, live, edit]);   // eslint-disable-line react-hooks/exhaustive-deps
  const grid = useGlide(list.map((p) => p.id).join());
  const put = (patch: Patch) => { const next = { ...f, ...patch }, q = writeFilters(next); startTransition(() => { setF(next); window.history.replaceState(null, '', q ? `?${q}` : location.pathname); }); };
  const pool = products.filter((p) => (!edit || edit.has(p)) && (!f.category || p.category === f.category) && (!f.dept || p.dept === 'all' || p.dept === f.dept));
  const tones = TONES.filter((t) => pool.some((p) => p.finishes.some((x) => x.tone === t))), materials = MATERIALS.filter((m) => pool.some((p) => p.material === m)), category = edit?.category ?? f.category;
  const sizes = category ? [...new Map(pool.filter((p) => p.options.length > 1).flatMap((p) => p.options).map((o) => [o.id, o.label]))] : [];
  const depts = !['women', 'men'].includes(id ?? '') && pool.some((p) => p.dept === 'women') && products.some((p) => (!edit || edit.has(p)) && p.dept === 'men');
  const cats = edit?.category ? [] : CATEGORIES.filter((c) => products.some((p) => (!edit || edit.has(p)) && p.category === c.id));
  const band = BANDS.find(([, a, b]) => a === f.min && b === f.max)?.[0];
  const flip = <T,>(all: T[], x: T) => (all.includes(x) ? all.filter((y) => y !== x) : [...all, x]);
  const chips: [string, Patch][] = [
    ...(f.q ? [[`“${f.q}”`, { q: '' }] as [string, Patch]] : []), ...(f.dept ? [[f.dept === 'women' ? 'Women' : 'Men', { dept: '' }] as [string, Patch]] : []), ...f.tones.map((t) => [t, { tones: flip(f.tones, t) }] as [string, Patch]), ...f.materials.map((m) => [m, { materials: flip(f.materials, m) }] as [string, Patch]),
    ...f.sizes.map((s) => [`Size ${s.toUpperCase()}`, { sizes: flip(f.sizes, s) }] as [string, Patch]), ...(f.min !== null || f.max !== null ? [[band ?? `€${f.min ?? 0} to ${f.max ? `€${f.max}` : 'any'}`, { min: null, max: null }] as [string, Patch]] : []),
    ...(f.limited ? [['Limited editions', { limited: false }] as [string, Patch]] : []), ...(f.inStock ? [['In stock', { inStock: false }] as [string, Patch]] : []),
  ];
  const clear = () => put({ ...NO_FILTERS, sort: f.sort, category: f.category });
  // Left alone, the page is laid out like a magazine: some pieces run large, and a collection interrupts the row.
  const plain = !chips.length && !f.category && f.sort === 'featured' && list.length > 6, big = (i: number) => plain && (i === 0 || i % 14 === 9), story = COLLECTIONS.find((c) => c.products.some((x) => list.slice(0, 4).some((p) => p.id === x))) ?? COLLECTIONS[0]!;

  return (
    <div className="wrap">
      <div className="toolbar">
        {cats.length > 1 && <div className="tabs catnav" role="group" aria-label="Category"><button type="button" className="tab" aria-pressed={!f.category} onClick={() => put({ category: '', sizes: [] })}>All</button>{cats.map((c) => <button type="button" className="tab" key={c.id} aria-pressed={f.category === c.id} onClick={() => put({ category: c.id, sizes: [] })}>{c.name}</button>)}</div>}
        <div className="toolrow"><p className="small quiet num" role="status">{list.length} {list.length === 1 ? 'piece' : 'pieces'}</p>
          <button type="button" className="link" onClick={() => setSheet(true)}>Filter{chips.length ? ` (${chips.length})` : ''}</button>
          <label className="sort"><span className="sr">Sort by</span><select aria-label="Sort by" value={f.sort} onChange={(e) => put({ sort: e.target.value as Filters['sort'] })}><option value="featured">{f.q ? 'Best match' : 'Our order'}</option><option value="newest">Newest</option><option value="price-up">Price, low to high</option><option value="price-down">Price, high to low</option>{live && Object.keys(live.sold).length > 0 && <option value="popular">Most bought</option>}</select></label></div>
        {chips.length > 0 && <div className="chiprow">{chips.map(([n, patch]) => <button type="button" className="chip" key={n} onClick={() => put(patch)} aria-label={`Remove ${n}`}>{n}<Icon name="close" /></button>)}<button type="button" className="link small" onClick={clear}>Clear all</button></div>}
      </div>
      {list.length ? <div className={`grid${plain ? ' mag' : ''}`} ref={grid}>{list.map((p, i) => <Fragment key={p.id}>{plain && i === 6 && <Link href={`/collections/${story.id}/`} className="tile" data-id="story"><Pic name={story.pictures[1]!.key} alt={story.pictures[1]!.alt} sizes="(min-width:62rem) 48vw, 100vw" /><span><b className="t2">{story.name}</b><span>{story.line}</span></span></Link>}<Card p={p} morph eager={i < 2} big={big(i)} sizes={big(i) ? '(min-width:62rem) 48vw, 100vw' : undefined} /></Fragment>)}</div>
        : <div className="empty"><h2 className="t3">Nothing matches all of that.</h2><p className="quiet">Try removing a filter. If you searched, check the spelling or use a simpler word, such as “coat” or “crimson”.</p><button type="button" className="btn" onClick={clear}>Clear filters</button></div>}
      <Modal open={sheet} onClose={() => setSheet(false)} label="Filters" className="drawer"><header><h2>Filter</h2><button type="button" className="icon" aria-label="Close filters" onClick={() => setSheet(false)}><Icon name="close" /></button></header>
        <div className="body filters">
          {depts && <fieldset><legend>For</legend>{([['', 'Everyone'], ['women', 'Women'], ['men', 'Men']] as const).map(([v, n]) => <label className="opt" key={v}><input type="radio" name="dept" checked={f.dept === v} onChange={() => put({ dept: v })} />{n}</label>)}</fieldset>}
          {tones.length > 1 && <fieldset><legend>Colour</legend>{tones.map((t) => <label className="opt" key={t}><input type="checkbox" checked={f.tones.includes(t)} onChange={() => put({ tones: flip(f.tones, t) })} /><i className="sw" style={{ background: SWATCH[t] }} />{t}</label>)}</fieldset>}
          {sizes.length > 1 && <fieldset><legend>Size</legend><div className="sizes">{sizes.map(([v, n]) => <label key={v}><input type="checkbox" checked={f.sizes.includes(v)} onChange={() => put({ sizes: flip(f.sizes, v) })} /><span>{n}</span></label>)}</div></fieldset>}
          {materials.length > 1 && <fieldset><legend>Material</legend>{materials.map((m) => <label className="opt" key={m}><input type="checkbox" checked={f.materials.includes(m)} onChange={() => put({ materials: flip(f.materials, m) })} />{m}</label>)}</fieldset>}
          <fieldset><legend>Price</legend><label className="opt"><input type="radio" name="price" checked={f.min === null && f.max === null} onChange={() => put({ min: null, max: null })} />Any</label>{BANDS.map(([n, a, b]) => <label className="opt" key={n}><input type="radio" name="price" checked={band === n} onChange={() => put({ min: a, max: b })} />{n}</label>)}</fieldset>
          {(hasApi || id !== 'limited') && <fieldset><legend>Show only</legend>{id !== 'limited' && <label className="opt"><input type="checkbox" checked={f.limited} onChange={(e) => put({ limited: e.target.checked })} />Limited editions</label>}{hasApi && <label className="opt"><input type="checkbox" checked={f.inStock} onChange={(e) => put({ inStock: e.target.checked })} />In stock</label>}</fieldset>}
        </div>
        <footer><button type="button" className="btn wide" onClick={() => setSheet(false)}>Show {list.length} {list.length === 1 ? 'piece' : 'pieces'}</button></footer></Modal>
    </div>
  );
}
export const Crumbs = ({ trail }: { trail: [string, string?][] }) => <nav className="crumbs" aria-label="Breadcrumb">{trail.map(([n, h], i) => <span key={n}>{i > 0 && <span aria-hidden="true" style={{ marginInlineEnd: '.5rem' }}>/</span>}{h ? <Link href={h}>{n}</Link> : <span aria-current="page">{n}</span>}</span>)}</nav>;
