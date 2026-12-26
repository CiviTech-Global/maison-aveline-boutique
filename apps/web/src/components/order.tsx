'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { money, policy } from '@noire/shared';
import { api, hasApi, type ApiFailure, type OrderView } from '@/lib/api';
import { get, set } from '@/lib/store';
import { countryName, NoServer } from './form';
import { Returns } from './returns';

export const STATUS: Record<OrderView['status'], string> = { awaiting_payment: 'Waiting for payment', confirmed: 'Confirmed', shipped: 'On its way', delivered: 'Delivered', cancelled: 'Cancelled' };
export const when = (s: string) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export function Order() {
  const [o, setO] = useState<OrderView | null>(null), [error, setError] = useState(''), [fresh, setFresh] = useState(false), [blank, setBlank] = useState(false);
  const load = () => { const q = new URLSearchParams(location.search), key = q.get('key'); return api<OrderView>('GET', `/orders/${encodeURIComponent(q.get('id')!)}${key ? `?key=${encodeURIComponent(key)}` : ''}`).then(setO); };
  useEffect(() => {
    if (!hasApi) return; const q = new URLSearchParams(location.search), id = q.get('id'), key = q.get('key'); if (!id) return setBlank(true); setFresh(q.has('new'));
    let tries = 0, gone = false, t: ReturnType<typeof setTimeout>;
    const poll = () => api<OrderView>('GET', `/orders/${encodeURIComponent(id)}${key ? `?key=${encodeURIComponent(key)}` : ''}`).then((v) => {
      if (gone) return; setO(v);
      if (sessionStorage.getItem('noire.paying') === id && v.paidAt) { sessionStorage.removeItem('noire.paying'); sessionStorage.removeItem('noire.submit'); setFresh(true); if (get().cart.length) set({ cart: [], promo: '' }); }
      if (v.status === 'awaiting_payment' && tries++ < 20) t = setTimeout(poll, 3000);
    }).catch((e: ApiFailure) => { if (!gone) setError(e.message); });
    void poll(); return () => { gone = true; clearTimeout(t); };
  }, []);
  if (!hasApi) return <><div className="wrap pagehead"><h1 className="t2">Your order</h1></div><NoServer what="There are no orders to track here." /></>;
  if (blank) return <div className="wrap"><div className="empty"><h1 className="t2">Track an order</h1><p className="quiet">Open the link in your confirmation email, or sign in to see every order you’ve placed.</p><Link className="btn" href="/account/">Sign in</Link></div></div>;
  if (error) return <div className="wrap"><div className="empty"><h1 className="t2">We can’t show that order</h1><p className="quiet">{error} Check that the whole link was copied, or sign in with the account you ordered from.</p><Link className="btn" href="/account/">Sign in</Link></div></div>;
  if (!o) return <div className="wrap split" style={{ paddingTop: '3rem' }}><div className="bone" style={{ height: '24rem' }} /><div className="bone" style={{ height: '18rem' }} /></div>;
  const path = o.status === 'cancelled' ? o.events.map((e) => e.status) : (['confirmed', 'shipped', 'delivered'] as const);
  return <>
    <div className="wrap pagehead"><h1 className="t2">{o.status === 'cancelled' ? 'This order was cancelled' : o.status === 'awaiting_payment' ? 'We’re waiting for your payment' : fresh ? 'Thank you, your order is in' : STATUS[o.status]}</h1><p className="lead quiet">Order {o.number}. {fresh && 'Keep this page’s address to check on it later.'}{o.status === 'awaiting_payment' && 'This page updates by itself once the payment goes through.'}</p></div>
    <div className="wrap split">
      <div className="step"><h2>Progress</h2><ol className="track">{[...new Set(path)].map((s) => { const e = o.events.findLast((x) => x.status === s); return <li key={s} className={e ? 'done' : ''}><div><b>{STATUS[s]}</b>{e ? <p className="small quiet">{when(e.at)}{e.note && `. ${e.note}`}</p> : <p className="small quiet">Not yet</p>}</div></li>; })}</ol>
        <h2 style={{ marginTop: '2rem' }}>Going to</h2><address style={{ fontStyle: 'normal' }}>{[o.address.name, o.address.line1, o.address.line2, [o.address.city, o.address.region, o.address.postcode].filter(Boolean).join(', '), countryName(o.address.country)].filter(Boolean).map((l) => <div key={l}>{l}</div>)}</address><p className="quiet" style={{ marginTop: '.75rem' }}>{policy.delivery.find((d) => d.id === o.delivery)?.detail}</p><Returns o={o} reload={load} /></div>
      <aside aria-label="Items"><h2 className="t3">What you ordered</h2><div className="sum num">{o.lines.map((l) => <div key={l.sku}><span>{l.qty > 1 && `${l.qty} × `}{l.name}{l.detail && <span className="small quiet" style={{ display: 'block' }}>{l.detail}</span>}</span><span>{money(l.unit * l.qty)}</span></div>)}{o.bundleDiscount > 0 && <div className="off"><span>{policy.set.name} saving</span><span>−{money(o.bundleDiscount)}</span></div>}{o.promoDiscount > 0 && <div className="off"><span>Code {o.promo}</span><span>−{money(o.promoDiscount)}</span></div>}<div><span>Delivery</span><span>{o.deliveryPrice ? money(o.deliveryPrice) : 'Free'}</span></div><div className="tot"><span>Total</span><span>{money(o.total)}</span></div></div><p className="small quiet">{o.refundedAt ? 'Refunded to your card.' : o.paidAt ? 'Paid.' : o.payment === 'on_delivery' ? 'To pay on delivery.' : 'Not paid yet.'}</p></aside>
    </div></>;
}
