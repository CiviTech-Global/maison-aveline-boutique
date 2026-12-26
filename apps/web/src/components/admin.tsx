'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { money, products, NEXT_RETURN, NEXT_STATUS, parseSku, RETURN_REASONS, TOPICS, type OrderStatus, type ReturnStatus, type Topic } from '@noire/shared';
import { api, hasApi, type OrderView, type ReturnView } from '@/lib/api';
import { say, useStore } from '@/lib/store';
import { countryName, Field, NoServer } from './form';
import { STATUS, when } from './order';
import { RETURN_WORDS } from './returns';

interface Variant { sku: string; productId: string; price: number; stock: number }
interface Promo { code: string; percent: number | null; amount: number | null; minSubtotal: number; uses: number; maxUses: number | null; endsAt: string | null; active: boolean }
interface Rev { id: string; productId: string; rating: number; title: string; body: string; hidden: boolean }
function useList<T>(path: string) { const [data, setData] = useState<T[] | null>(null); const load = useCallback(() => api<T[]>('GET', path).then(setData).catch((e: Error) => say(e.message)), [path]); useEffect(() => { void load(); }, [load]); return { data, load, setData }; }
const Wait = () => <div className="bone" style={{ height: '14rem' }} />;
const label = (sku: string) => { const v = parseSku(sku); return v ? `${v.product.name}, ${v.finish.name}${v.product.options.length > 1 ? `, ${v.option.label}` : ''}` : sku; };

export function Admin() {
  const me = useStore((s) => s.me), [tab, setTab] = useState(0);
  if (!hasApi) return <NoServer what="There’s no shop to manage here." />;
  if (!me) return <div className="wrap panel"><Wait /></div>;
  if (me.user?.role !== 'admin') return <div className="wrap"><div className="empty"><p className="t3">This page is for shop staff.</p><Link className="btn" href="/account/">Sign in</Link></div></div>;
  const Tab = [Orders, Returns, Messages, Stock, Drops, Promos, Reviews][tab]!;
  return <div className="wrap panel" style={{ maxWidth: '110rem' }}><div className="tabs" role="group" aria-label="Admin">{['Orders', 'Returns', 'Messages', 'Stock and prices', 'Drops', 'Discount codes', 'Reviews'].map((n, i) => <button type="button" key={n} className="tab" aria-pressed={i === tab} onClick={() => setTab(i)}>{n}</button>)}</div><Tab /></div>;
}
const VERB: Partial<Record<OrderStatus, string>> = { shipped: 'Mark shipped', delivered: 'Mark delivered', cancelled: 'Cancel order' };
function Orders() {
  const [status, setStatus] = useState(''), { data, load } = useList<OrderView>(`/admin/orders${status ? `?status=${status}` : ''}`), [sure, setSure] = useState(''), [track, setTrack] = useState<Record<string, string>>({});
  const move = (o: OrderView, to: OrderStatus) => { if (to === 'cancelled' && sure !== o.id) return setSure(o.id); setSure(''); void api('PATCH', `/admin/orders/${o.id}`, { status: to, tracking: to === 'shipped' ? track[o.id] || undefined : undefined }).then(() => { say(`${o.number} is ${STATUS[to].toLowerCase()}`); void load(); }).catch((e: Error) => say(e.message)); };
  return <><label className="field" style={{ maxWidth: '16rem' }}><span>Show</span><select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All orders</option>{Object.entries(STATUS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
    {!data ? <Wait /> : !data.length ? <p className="quiet">No orders here.</p> : <ul className="extras">{data.map((o) => <li key={o.id} className="extra" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><div><Link className="link" href={`/order/?id=${o.id}`}><b>{o.number}</b></Link> <span className="num">{money(o.total)}</span>, {STATUS[o.status].toLowerCase()}{o.paidAt ? ', paid' : ', not paid'}<p className="small quiet">{when(o.createdAt)}. {o.email}. {o.address.name}, {o.address.city}, {countryName(o.address.country)}</p><p className="small">{o.lines.map((l) => `${l.qty} × ${l.name}${l.detail ? ` (${l.detail})` : ''}`).join(', ')}</p></div>
      <div className="acts" style={{ flexWrap: 'wrap', justifyContent: 'end' }}>{NEXT_STATUS[o.status].includes('shipped') && <input className="input slim" placeholder="Tracking number" aria-label={`Tracking number for ${o.number}`} value={track[o.id] ?? ''} onChange={(e) => setTrack({ ...track, [o.id]: e.target.value })} />}{NEXT_STATUS[o.status].map((s) => <button type="button" key={s} className={s === 'cancelled' ? 'btn line' : 'btn'} style={{ minHeight: '2.5rem' }} onClick={() => move(o, s)}>{s === 'cancelled' && sure === o.id ? (o.paidAt && o.payment === 'card' ? `Refund ${money(o.total)} and cancel?` : 'Yes, cancel it') : VERB[s]}</button>)}</div></li>)}</ul>}</>;
}
type Ret = ReturnView & { orderId: string; orderNumber: string; email: string; payment: string };
const RVERB: Partial<Record<ReturnStatus, string>> = { approved: 'Approve', refunded: 'Refund', declined: 'Decline' };
function Returns() {
  const { data, load } = useList<Ret>('/admin/returns'); if (!data) return <Wait />; if (!data.length) return <p className="quiet">No returns yet.</p>;
  return <ul className="extras">{data.map((r) => <li key={r.id} className="extra" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}><div><b>{r.number}</b>, {RETURN_WORDS[r.status].toLowerCase()}. <Link className="link" href={`/order/?id=${r.orderId}`}>{r.orderNumber}</Link><p className="small quiet">{when(r.createdAt)}. {r.email}. {RETURN_REASONS[r.reason]}</p><p className="small">{r.lines.map((l) => `${l.qty} × ${label(l.sku)}`).join('; ')}</p>{r.note && <p className="small">“{r.note}”</p>}{r.reply && <p className="small quiet">You wrote: {r.reply}</p>}</div>
    {NEXT_RETURN[r.status].length > 0 ? <form className="acts" style={{ flexWrap: 'wrap', alignItems: 'end' }} onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const d = new FormData(e.currentTarget), to = (e.nativeEvent as SubmitEvent).submitter!.getAttribute('value') as ReturnStatus; void api('PATCH', `/admin/returns/${r.id}`, { status: to, reply: String(d.get('reply') ?? '') || undefined, ...(to === 'refunded' ? { refund: Math.round(Number(d.get('refund')) * 100), restock: d.has('restock') } : {}) }).then(() => { say(`${r.number} is ${to}`); void load(); }).catch((x: Error) => say(x.message)); }}>
      <Field label="Note to the customer (optional)" name="reply" maxLength={2000} />{r.status === 'approved' && <><Field label="Refund, EUR" name="refund" type="number" step="0.01" min="0" defaultValue={(r.refund / 100).toFixed(2)} /><label className="tick"><input type="checkbox" name="restock" defaultChecked />Put back in stock</label></>}
      {NEXT_RETURN[r.status].map((s) => <button key={s} name="to" value={s} className={s === 'declined' ? 'btn line' : 'btn'}>{RVERB[s]}</button>)}</form> : <p className="small">{r.status === 'refunded' ? `Refunded ${money(r.refund)}${r.payment === 'card' ? ' to the card' : ', to be paid back by hand'}` : 'Closed'}</p>}</li>)}</ul>;
}
interface Msg { id: string; name: string; email: string; topic: Topic; order: string; body: string; reply: string; closedAt: string | null; createdAt: string }
function Messages() {
  const { data, load } = useList<Msg>('/admin/messages'); if (!data) return <Wait />; if (!data.length) return <p className="quiet">No messages.</p>;
  const act = (m: Msg, reply?: string) => void api('PATCH', `/admin/messages/${m.id}`, reply ? { reply } : {}).then(() => { say(reply ? 'Answer sent' : 'Marked as done'); void load(); }).catch((e: Error) => say(e.message));
  return <ul className="extras">{data.map((m) => <li key={m.id} className="extra" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}><div><b>{TOPICS[m.topic]}{m.order && `, ${m.order}`}</b><p className="small quiet">{m.name}, <a className="link" href={`mailto:${m.email}`}>{m.email}</a>, {when(m.createdAt)}{m.closedAt && '. Done'}</p><p style={{ whiteSpace: 'pre-wrap' }}>{m.body}</p>{m.reply && <p className="small quiet">You answered: {m.reply}</p>}</div>
    {!m.closedAt && <form className="acts" style={{ alignItems: 'end', flexWrap: 'wrap' }} onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); act(m, String(new FormData(e.currentTarget).get('reply')).trim()); }}><label className="field grow"><span>Answer by email</span><textarea className="input" name="reply" required maxLength={4000} rows={2} /></label><button className="btn">Send</button><button type="button" className="btn line" onClick={() => act(m)}>Mark as done</button></form>}</li>)}</ul>;
}
function Stock() {
  const { data, setData } = useList<Variant>('/admin/variants'), [q, setQ] = useState(''), [low, setLow] = useState(false); if (!data) return <Wait />;
  const save = (sku: string, body: object) => api<Variant>('PATCH', `/admin/variants/${sku}`, body).then((v) => { setData(data.map((x) => (x.sku === sku ? v : x))); say('Saved'); }).catch((e: Error) => say(e.message));
  const list = data.filter((v) => (!low || v.stock < 3) && label(v.sku).toLowerCase().includes(q.toLowerCase()));
  return <><div className="acts" style={{ alignItems: 'end', flexWrap: 'wrap' }}><Field label="Find an item" value={q} onChange={(e) => setQ(e.target.value)} /><label className="tick" style={{ paddingBottom: '.9rem' }}><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} />Fewer than 3 left</label></div>
    <div className="tablewrap"><table className="data"><thead><tr><th scope="col">Item</th><th scope="col">In stock</th><th scope="col">Add or remove</th><th scope="col">Price, EUR</th></tr></thead><tbody>{list.map((v) => <tr key={v.sku}><td>{label(v.sku)}</td><td className="num">{v.stock}</td>
      <td><form className="acts" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, n = Number(new FormData(f).get('n')); if (n) void save(v.sku, { addStock: n }).then(() => f.reset()); }}><input className="input" name="n" type="number" step="1" placeholder="+10" aria-label={`Change stock of ${label(v.sku)}`} /><button className="btn line">Apply</button></form></td>
      <td><form className="acts" key={v.price} onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void save(v.sku, { price: Math.round(Number(new FormData(e.currentTarget).get('p')) * 100) }); }}><input className="input num" name="p" type="number" step="0.01" min="0.01" defaultValue={(v.price / 100).toFixed(2)} aria-label={`Price of ${label(v.sku)}`} /><button className="btn line">Save</button></form></td></tr>)}</tbody></table></div></>;
}
/** Opening times. Until then the server refuses to sell the piece. */
function Drops() {
  const { data, load } = useList<{ productId: string; opensAt: string }>('/admin/drops'); if (!data) return <Wait />;
  const at = new Map(data.map((d) => [d.productId, d.opensAt])), local = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
  const save = (id: string, opensAt: string | null) => void api('PUT', `/admin/drops/${id}`, { opensAt }).then(() => { say(opensAt ? 'Opening time saved' : 'On sale now'); void load(); }).catch((e: Error) => say(e.message));
  return <><p className="quiet">A piece with an opening time shows a countdown and can’t be ordered before then. Times are in your own time zone.</p><ul className="extras">{products.filter((p) => p.drop).map((p) => { const t = at.get(p.id), waits = !!t && new Date(t) > new Date(); return <li key={p.id} className="extra" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><div><b>{p.name}</b><p className="small quiet">{waits ? `Opens ${new Date(t).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : 'On sale'}</p></div>
    <form className="acts" style={{ flexWrap: 'wrap', alignItems: 'end' }} onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('at')); if (v) save(p.id, new Date(v).toISOString()); }}><input key={t} className="input slim" style={{ width: '14rem' }} type="datetime-local" name="at" aria-label={`Opening time of ${p.name}`} defaultValue={waits ? local(t) : ''} /><button className="btn">Save</button>{waits && <button type="button" className="btn line" onClick={() => save(p.id, null)}>Open now</button>}</form></li>; })}</ul></>;
}
function Promos() {
  const { data, load } = useList<Promo>('/admin/promos'), [kind, setKind] = useState('percent'), [error, setError] = useState('');
  const add = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f), n = Number(d.get('value')), uses = Number(d.get('max')), end = String(d.get('ends')); void api('POST', '/admin/promos', { code: d.get('code'), percent: kind === 'percent' ? n : null, amount: kind === 'amount' ? Math.round(n * 100) : null, minSubtotal: Math.round(Number(d.get('min')) * 100), maxUses: uses || null, endsAt: end ? `${end}T23:59:59Z` : null }).then(() => { setError(''); f.reset(); void load(); }).catch((x: Error) => setError(x.message)); };
  return <><form className="form" style={{ maxWidth: '40rem' }} onSubmit={add}><h2 className="t3">New code</h2><div className="pairs"><Field label="Code" name="code" required /><label className="field"><span>Type</span><select className="input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="percent">Percent off</option><option value="amount">Euros off</option></select></label><Field label={kind === 'percent' ? 'Percent' : 'Euros'} name="value" type="number" min="1" required /><Field label="Minimum spend, EUR" name="min" type="number" min="0" defaultValue="0" /><Field label="How many times (optional)" name="max" type="number" min="1" /><Field label="Last day (optional)" name="ends" type="date" /></div>{error && <p className="note bad" role="alert">{error}</p>}<div><button className="btn">Create code</button></div></form>
    {!data ? <Wait /> : <div className="tablewrap"><table className="data"><thead><tr>{['Code', 'Saving', 'Minimum', 'Used', 'Ends', ''].map((h) => <th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{data.map((p) => <tr key={p.code}><td>{p.code}</td><td>{p.percent ? `${p.percent}%` : money(p.amount!)}</td><td>{money(p.minSubtotal)}</td><td>{p.uses}{p.maxUses ? ` of ${p.maxUses}` : ''}</td><td>{p.endsAt ? when(p.endsAt) : 'Never'}</td><td>{p.active ? <button type="button" className="link" onClick={() => void api('DELETE', `/admin/promos/${p.code}`).then(load)}>Stop</button> : 'Stopped'}</td></tr>)}</tbody></table></div>}</>;
}
function Reviews() {
  const { data, load } = useList<Rev>('/admin/reviews'); if (!data) return <Wait />; if (!data.length) return <p className="quiet">No reviews yet.</p>;
  return <ul className="extras">{data.map((r) => <li key={r.id} className="extra" style={{ gridTemplateColumns: '1fr auto' }}><div><b>{r.rating}/5, {r.title}</b><p className="small quiet">{r.productId}</p><p>{r.body}</p></div><button type="button" className="btn line" onClick={() => void api('PATCH', `/admin/reviews/${r.id}`, { hidden: !r.hidden }).then(load)}>{r.hidden ? 'Show' : 'Hide'}</button></li>)}</ul>;
}
