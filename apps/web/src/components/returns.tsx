'use client';
import { useState, type FormEvent } from 'react';
import { money, parseSku, policy, RETURN_REASONS, returnRequest, type ReturnStatus } from '@noire/shared';
import { api, type ApiFailure, type OrderView } from '@/lib/api';
import { say } from '@/lib/store';

export const RETURN_WORDS: Record<ReturnStatus, string> = { requested: 'Waiting for our answer', approved: 'Approved, waiting for your parcel', refunded: 'Refunded', declined: 'Declined' };

/** Lets the buyer send pieces back once an order has been delivered, and shows what happened to each return. */
export function Returns({ o, reload }: { o: OrderView; reload: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  const got = o.events.find((e) => e.status === 'delivered'), left = (sku: string) => o.lines.find((l) => l.sku === sku)!.qty - o.returns.filter((r) => r.status !== 'declined').flatMap((r) => r.lines).filter((l) => l.sku === sku).reduce((s, l) => s + l.qty, 0);
  const can = o.lines.filter((l) => left(l.sku) > 0), until = got && new Date(new Date(got.at).getTime() + policy.returnsDays * 864e5), late = until && until < new Date();
  if (o.status !== 'delivered') return null;
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const d = new FormData(e.currentTarget), body = { lines: can.map((l) => ({ sku: l.sku, qty: Number(d.get(l.sku) ?? 0) })).filter((l) => l.qty > 0), reason: d.get('reason'), note: String(d.get('note')) }, v = returnRequest.safeParse(body);
    if (!v.success) return setProblem(v.error.issues[0]!.message);
    setBusy(true); setProblem('');
    try { const key = new URLSearchParams(location.search).get('key'), r = await api<{ number: string }>('POST', `/orders/${o.id}/returns${key ? `?key=${encodeURIComponent(key)}` : ''}`, v.data); await reload(); setOpen(false); say(`Return ${r.number} is with us`); } catch (x) { setProblem((x as ApiFailure).message); } finally { setBusy(false); }
  };
  return (
    <section className="returns" aria-labelledby="ret"><h2 id="ret">Returns</h2>
      {o.returns.map((r) => <div className="note" key={r.id}><b>{r.number}: {RETURN_WORDS[r.status].toLowerCase()}</b><p className="small">{r.lines.map((l) => `${l.qty > 1 ? `${l.qty} × ` : ''}${parseSku(l.sku)?.product.name ?? l.sku}`).join(', ')}. {r.status === 'refunded' ? 'Refunded' : 'Expected refund'} {money(r.refund)}.</p>{r.reply && <p className="small">{r.reply}</p>}</div>)}
      {!can.length ? null : late ? <p className="quiet">The time to return this order has passed. <a className="link" href={`${process.env.NEXT_PUBLIC_BASE ?? ''}/contact/`}>Write to us</a> if a piece is faulty.</p> : !open ? <><p className="quiet">You can send pieces back until {until!.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.</p><button type="button" className="btn line" onClick={() => setOpen(true)}>Return something</button></>
        : <form className="form" onSubmit={send}><fieldset className="form"><legend className="lab">What are you sending back?</legend>{can.map((l) => <label className="retline" key={l.sku}><span>{l.name}<small className="quiet"> {l.detail}</small></span><select className="input" name={l.sku} defaultValue="0" aria-label={`How many: ${l.name}, ${l.detail}`}>{Array.from({ length: left(l.sku) + 1 }, (_, n) => <option key={n} value={n}>{n ? n : 'Keep'}</option>)}</select></label>)}</fieldset>
          <label className="field"><span>Why?</span><select className="input" name="reason" defaultValue="fit">{Object.entries(RETURN_REASONS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
          <label className="field"><span>Anything we should know? (optional)</span><textarea className="input" name="note" maxLength={1000} rows={3} /></label>
          <div role="alert">{problem && <p className="note bad">{problem}</p>}</div><div className="acts"><button className="btn" disabled={busy}>Ask for a return</button><button type="button" className="btn line" onClick={() => setOpen(false)}>Cancel</button></div></form>}
    </section>
  );
}
