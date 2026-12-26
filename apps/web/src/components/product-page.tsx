'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, ViewTransition, type FormEvent } from 'react';
import { CATEGORIES, money, policy, skuOf, STUDIOS, type Product } from '@noire/shared';
import { api, ApiFailure, hasApi, type Review } from '@/lib/api';
import { finishOf } from '@/lib/media';
import { addToBag, priceIn, remember, say, stockIn, toggleCompare, toggleWish, useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Crumbs } from './catalogue';
import { Icon, Slash, Stars } from './icons';
import { Timer, useOpening } from './opening';
import { Pic, Shot, shotAlt } from './product';
import { guideFor, SizeTable } from './size-guide';
import { Viewer } from './viewer';
import type { View } from './viewer-scene';

const PARTS: Record<string, [View, string][]> = { bags: [['whole', 'Whole'], ['front', 'Front'], ['side', 'Side'], ['detail', 'Seam']], accessories: [['whole', 'Whole'], ['front', 'Front'], ['side', 'Side']], jewelry: [['whole', 'Whole'], ['front', 'Front'], ['detail', 'Close up']] };

function Gallery({ p, finish }: { p: Product; finish: string }) {
  const reel = useRef<HTMLDivElement>(null), [at, setAt] = useState(0), [zoom, setZoom] = useState(false), [close, setClose] = useState(false), [three, setThree] = useState(false), [view, setView] = useState<View>('whole');
  const shots = finishOf(p, finish).shots, i = Math.min(at, shots.length - 1);
  useEffect(() => { if (p.has3d && new URLSearchParams(location.search).get('view') === '3d') setThree(true); }, [p]);
  return (
    <div className="gallery">
      {three && <div className="stage3d steel"><Viewer p={p} finish={finish} view={view} zoom sizes="(min-width:62rem) 60vw, 100vw" /><div className="tabs parts" role="group" aria-label="Look at">{PARTS[p.category]!.map(([v, n]) => <button type="button" key={v} className="tab" aria-pressed={v === view} onClick={() => setView(v)}>{n}</button>)}</div></div>}
      <div className={`frames n${Math.min(shots.length, 4)}`} ref={reel} hidden={three} onScroll={(e) => { const r = e.currentTarget, n = Math.round(r.scrollLeft / r.clientWidth); if (n !== at) setAt(n); }}>
        {shots.map((s, n) => { const b = <button type="button" key={s.key} className="frame" aria-label={`Enlarge: ${shotAlt(p, finish, n)}`} onClick={() => { setAt(n); setClose(false); setZoom(true); }}><Shot p={p} finish={finish} i={n} sizes={shots.length === 1 ? '(min-width:62rem) 60vw, 100vw' : '(min-width:62rem) 31vw, 100vw'} eager={n === 0} /></button>; return n ? b : <ViewTransition key={s.key} name={`photo-${p.id}`} share="auto" default="none">{b}</ViewTransition>; })}
      </div>
      {shots.length > 1 && !three && <p className="counter num" aria-hidden="true">{i + 1} / {shots.length}</p>}
      {p.has3d && <button type="button" className="btn line three" aria-pressed={three} onClick={() => { setView('whole'); setThree(!three); }}><Icon name="cube" />{three ? 'Back to the pictures' : 'Turn it in 3D'}</button>}
      <Modal open={zoom} onClose={() => setZoom(false)} label={`${p.name}, enlarged`} className="zoom">
        <button type="button" className="icon" aria-label="Close" onClick={() => setZoom(false)}><Icon name="close" /></button>
        {zoom && <div className={`pan${close ? ' in' : ''}`} ref={(el) => { if (el && close) el.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 4); }} onClick={() => setClose(!close)}><Pic name={shots[i]!.key} alt={shotAlt(p, finish, i)} sizes="1350px" /></div>}
        {shots.length > 1 && <div className="zoomnav"><button type="button" className="icon" aria-label="Previous picture" onClick={() => { setClose(false); setAt((i + shots.length - 1) % shots.length); }}><Icon name="left" /></button><button type="button" className="icon" aria-label="Next picture" onClick={() => { setClose(false); setAt((i + 1) % shots.length); }}><Icon name="right" /></button></div>}
      </Modal>
    </div>
  );
}

export function ProductPage({ p }: { p: Product }) {
  const single = p.options.length === 1, [finish, setFinish] = useState(p.finishes[0]!.id), [option, setOption] = useState(single ? p.options[0]!.id : ''), [ask, setAsk] = useState(false), [guide, setGuide] = useState(false), [away, setAway] = useState(false), add = useRef<HTMLDivElement>(null), sizes = useRef<HTMLFieldSetElement>(null);
  const live = useStore((s) => s.live), ready = useStore((s) => s.ready), wished = useStore((s) => s.wishlist.includes(p.id));
  const sku = skuOf(p.id, finish, option || p.options[0]!.id), o = p.options.find((x) => x.id === option) ?? p.options[0]!, f = finishOf(p, finish), price = priceIn(live)(sku) ?? o.price, stock = option ? stockIn(live, sku) : null, rating = live?.ratings[p.id], kind = guideFor(p), opens = useOpening(p.id), comparing = useStore((s) => s.compare.includes(p.id));
  useEffect(() => { const c = new URLSearchParams(location.search).get('finish'); if (p.finishes.some((x) => x.id === c)) setFinish(c!); }, [p]);
  useEffect(() => { if (ready) remember(p.id); }, [ready, p.id]);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting && e!.boundingClientRect.top < 0)); io.observe(add.current!); return () => io.disconnect(); }, []);
  const pick = (id: string) => { setFinish(id); window.history.replaceState(null, '', id === p.finishes[0]!.id ? location.pathname : `?finish=${id}`); };
  const buy = () => { if (option) return addToBag(sku); setAsk(true); sizes.current?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); sizes.current?.querySelector('input')?.focus({ preventScroll: true }); };
  const std = policy.delivery[0], studio = STUDIOS.find((s) => s.id === p.studio)!, inSet = (policy.set.products as readonly string[]).includes(p.id);
  return <>
    <div className="pdp">
      <Gallery p={p} finish={finish} />
      <div className="buywrap light"><div className="buy">
        <div><Crumbs trail={[['Shop', '/shop/'], [CATEGORIES.find((c) => c.id === p.category)!.name, `/${p.category}/`]]} /><h1>{p.name}</h1><p className="tagline">{p.line}</p>{rating && <a href="#reviews" className="small rate"><Stars value={rating[0]} /> {rating[0]} from {rating[1]} {rating[1] === 1 ? 'review' : 'reviews'}</a>}</div>
        {(p.drop || p.limited) && <p className="badge"><Slash />{p.drop ? 'Drop, made once in small numbers' : 'Limited edition, not repeated'}</p>}
        <p className="cost num" aria-live="polite">{money(price)}</p>
        {p.finishes.length > 1 ? <fieldset><legend className="lab">Colour: <span>{f.name}</span></legend><div className="chips">{p.finishes.map((x) => <label key={x.id} title={x.name}><input type="radio" name="finish" checked={x.id === finish} onChange={() => pick(x.id)} aria-label={x.name} /><i style={{ '--c': x.swatch } as React.CSSProperties} /></label>)}</div></fieldset> : <p className="lab">Colour: <span>{f.name}</span></p>}
        {!single && <fieldset ref={sizes} aria-describedby={ask && !option ? 'size-ask' : undefined}><legend className="lab">Size{option && <>: <span>{o.label}</span></>}</legend><div className="sizes">{p.options.map((x) => { const none = stockIn(live, skuOf(p.id, finish, x.id)) === 0; return <label key={x.id} className={none ? 'none' : ''}><input type="radio" name="option" checked={x.id === option} onChange={() => { setOption(x.id); setAsk(false); }} aria-label={none ? `${x.label}, sold out` : x.label} /><span>{x.label}</span></label>; })}</div>
          {ask && !option && <p className="err" id="size-ask" role="alert">Choose a size first</p>}
          <p className="small quiet fitline">{p.fit} {kind && <button type="button" className="link" onClick={() => setGuide(true)}>Size guide</button>}</p></fieldset>}
        <div ref={add} className="acts">{opens ? <button type="button" className="btn grow" disabled><Timer at={opens} /></button> : stock === 0 ? <Alert sku={sku} /> : <button type="button" className="btn red grow" onClick={buy}>Add to bag</button>}<button type="button" className="btn line fav" aria-pressed={wished} aria-label={`Save ${p.name} to wishlist`} onClick={() => toggleWish(p.id)}><Icon name="heart" /></button></div>
        <button type="button" className="link small" style={{ justifySelf: 'start', marginTop: '-.6rem' }} aria-pressed={comparing} onClick={() => toggleCompare(p.id)}>{comparing ? 'Comparing. Take it out' : 'Compare with others'}</button>
        {opens && <p className="small" role="status" style={{ marginTop: '-.6rem' }}>On sale from {new Date(opens).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}, your time.</p>}
        {stock !== null && !opens && <p className="small" role="status" style={{ marginTop: '-.6rem' }}>{stock === 0 ? 'Sold out in this version.' : stock < 3 ? `Only ${stock} left.` : 'In stock.'}</p>}
        {inSet && <p className="note">Take {policy.set.percent}% off {policy.set.name} pieces when you buy two or more together. The saving shows in your bag.</p>}
        <div className="folds">
          <details open><summary>Description</summary><p>{p.description}</p></details>
          <details><summary>Materials and details</summary><dl>{p.details.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></details>
          <details><summary>{single ? 'Size' : 'Fit and sizes'}</summary><p>{p.fit}</p></details>
          <details><summary>Designed by</summary><p>{studio.name}, one of our four studios. {studio.line} <Link className="link" href={`/${studio.id}/`}>See everything from {studio.name}</Link></p></details>
          <details><summary>Care</summary><p>{p.care}</p></details>
          <details><summary>Delivery and returns</summary><p>{price >= std.freeFrom ? 'Free standard delivery' : `Standard delivery is ${money(std.price)}, or free from ${money(std.freeFrom)}`}, {std.detail}. Express is {money(policy.delivery[1].price)}.</p><p>You have {policy.returnsDays} days to send it back. {(policy.sealedOnly as readonly string[]).includes(p.id) && 'For hygiene, this one can only come back with its seal unbroken. '}<Link className="link" href="/help/#returns">How returns work</Link></p></details>
        </div>
      </div></div>
    </div>
    {kind && <Modal open={guide} onClose={() => setGuide(false)} label="Size guide" className="drawer wide"><header><h2>Size guide</h2><button type="button" className="icon" aria-label="Close size guide" onClick={() => setGuide(false)}><Icon name="close" /></button></header><div className="body"><SizeTable kind={kind} /><p className="quiet" style={{ marginTop: '1.5rem' }}>{p.fit}</p><p className="quiet" style={{ marginTop: '.75rem' }}>{kind === 'ring' ? 'Wrap a strip of paper around your finger and measure it in millimetres. That number is your size.' : kind === 'shoes' ? 'Stand on a sheet of paper, mark the heel and the longest toe, and measure between them.' : 'Measure over thin clothes, with the tape level and not tight.'}</p></div></Modal>}
    <div className={`stickbuy${away ? ' on' : ''}`} inert={!away}><span><b>{p.name}</b><br /><span className="small num">{money(price)}{option && !single && `, size ${o.label}`}</span></span><button type="button" className="btn red" disabled={stock === 0 || !!opens} onClick={buy}>{opens ? 'Not open yet' : stock === 0 ? 'Sold out' : option ? 'Add to bag' : 'Choose a size'}</button></div>
  </>;
}

function Alert({ sku }: { sku: string }) {
  const user = useStore((s) => s.me?.user), [done, setDone] = useState(false);
  useEffect(() => setDone(false), [sku]);
  if (!user) return <Link className="btn line grow" href="/account/">Sign in to hear when it’s back</Link>;
  return <button type="button" className="btn grow" disabled={done} onClick={() => void api('POST', '/alerts', { sku }).then(() => { setDone(true); say('We’ll tell you in your account when it’s back'); }).catch((e: Error) => say(e.message))}>{done ? 'We’ll let you know' : 'Tell me when it’s back'}</button>;
}

export function Reviews({ p }: { p: Product }) {
  const [data, setData] = useState<{ reviews: Review[]; canReview: boolean } | null>(null), [error, setError] = useState(''), [sent, setSent] = useState(false), user = useStore((s) => s.me?.user);
  const load = () => api<{ reviews: Review[]; canReview: boolean }>('GET', `/products/${p.id}/reviews`).then(setData).catch((e: Error) => setError(e.message));
  useEffect(() => { if (hasApi) void load(); }, [p.id, user]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!hasApi) return null;
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const d = new FormData(e.currentTarget); void api('POST', `/products/${p.id}/reviews`, { rating: Number(d.get('rating')), title: d.get('title'), body: d.get('body') }).then(() => { setSent(true); setError(''); void load(); }).catch((x: ApiFailure) => setError(x.message)); };
  return (
    <section className="wrap section twocol" id="reviews"><div><h2 className="t2">Reviews</h2><p className="quiet" style={{ marginTop: '1rem', maxWidth: '32ch' }}>Only people who bought this here can review it, once it’s been delivered.</p></div>
      <div>
        {!data && !error && <div className="bone" style={{ height: '6rem' }} />}{error && <p className="note bad" role="alert">{error}</p>}
        {data?.reviews.length === 0 && <p className="t3">No reviews yet.</p>}
        {data?.reviews.map((r) => <article className="review" key={r.id}><Stars value={r.rating} /><h3 className="t3">{r.title}</h3><p>{r.body}</p><p className="small quiet">{r.name}, {new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p></article>)}
        {data?.canReview && !sent && <form className="form" style={{ marginTop: '2rem', maxWidth: '32rem' }} onSubmit={submit}><h3 className="t3">Write yours</h3><label className="field"><span>Rating</span><select className="input" name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}</select></label><label className="field"><span>Title</span><input className="input" name="title" maxLength={100} required /></label><label className="field"><span>What should others know?</span><textarea className="input" name="body" maxLength={2000} required /></label><button className="btn">Post review</button></form>}
        {sent && <p className="note" role="status">Thank you. Your review is up.</p>}
      </div></section>
  );
}
