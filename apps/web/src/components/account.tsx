'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { address as addressSchema, credentials, money, password, registration } from '@noire/shared';
import { api, hasApi, type ApiFailure, type OrderView, type SavedAddress } from '@/lib/api';
import { refreshMe, say, set, useStore } from '@/lib/store';
import { AddressFields, BLANK, check, countryName, Field, focusFirstError, NoServer } from './form';
import { STATUS, when } from './order';

function useForm(send: (d: Record<string, string>) => Promise<unknown>) {
  const [errors, setErrors] = useState<Record<string, string>>({}), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget, d = Object.fromEntries(new FormData(form)) as Record<string, string>; setProblem(''); setErrors({}); setBusy(true); try { await send(d); form.reset(); } catch (x) { const f = x as ApiFailure; setErrors(f.fields ?? {}); if (!Object.keys(f.fields ?? {}).length) setProblem(f.message); focusFirstError(); } finally { setBusy(false); } };
  return { errors, busy, submit, alert: <div role="alert">{problem && <p className="note bad">{problem}</p>}</div> };
}
const invalid = (fields: Record<string, string>) => Object.assign(new Error('Check the form'), { fields });

export function Account() {
  const me = useStore((s) => s.me);
  if (!hasApi) return <NoServer what="Accounts aren’t open yet." />;
  if (!me) return <div className="wrap panel"><div className="bone" style={{ height: '18rem' }} /></div>;
  return me.user ? <Home /> : <SignIn />;
}

function SignIn() {
  const [mode, setMode] = useState<'in' | 'new' | 'forgot'>('in'), [sent, setSent] = useState(false), router = useRouter(), config = useStore((s) => s.config);
  const f = useForm(async (d) => {
    if (mode === 'forgot') { await api('POST', '/auth/forgot', { email: d.email }); return setSent(true); }
    const v = mode === 'new' ? check(registration, d) : check(credentials, d); if (v.errors) throw invalid(v.errors);
    await api('POST', mode === 'new' ? '/auth/register' : '/auth/login', v.data); await refreshMe(true);
    if (new URLSearchParams(location.search).get('next') === '/checkout/') router.push('/checkout/');
  });
  return (
    <div className="wrap panel" style={{ maxWidth: '110rem' }}><div style={{ maxWidth: '26rem', display: 'grid', gap: '1.5rem' }}>
      {mode !== 'forgot' && <div className="tabs" role="group" aria-label="Sign in or register"><button type="button" className="tab" aria-pressed={mode === 'in'} onClick={() => setMode('in')}>Sign in</button><button type="button" className="tab" aria-pressed={mode === 'new'} onClick={() => setMode('new')}>Create an account</button></div>}
      {mode === 'forgot' && <h2 className="t3">Reset your password</h2>}
      {sent && mode === 'forgot' ? <p className="note" role="status">If that address has an account, a link is on its way. It works for an hour.</p> : <form className="form" key={mode} noValidate onSubmit={f.submit}>
        {mode === 'new' && <Field label="Name" name="name" autoComplete="name" error={f.errors.name} />}<Field label="Email" name="email" type="email" autoComplete="email" error={f.errors.email} />
        {mode !== 'forgot' && <Field label="Password" name="password" type="password" autoComplete={mode === 'new' ? 'new-password' : 'current-password'} hint={mode === 'new' ? 'At least 10 characters' : undefined} error={f.errors.password} />}
        {f.alert}<button className="btn" disabled={f.busy}>{mode === 'new' ? 'Create account' : mode === 'in' ? 'Sign in' : 'Send the link'}</button></form>}
      {mode === 'forgot' ? <button type="button" className="link" onClick={() => { setMode('in'); setSent(false); }}>Back to sign in</button> : config?.email && mode === 'in' && <button type="button" className="link" onClick={() => setMode('forgot')}>Forgot your password?</button>}
    </div></div>
  );
}

type Tab = 'orders' | 'addresses' | 'messages' | 'details';
function Home() {
  const me = useStore((s) => s.me)!, u = me.user!, [tab, setTab] = useState<Tab>('orders');
  return (
    <div className="wrap panel" style={{ maxWidth: '110rem' }}><p className="lead quiet">Signed in as {u.name}. {u.role === 'admin' && <Link className="link" href="/admin/">Open shop admin</Link>}</p>
      <div className="tabs" role="group" aria-label="Account">{([['orders', 'Orders'], ['addresses', 'Addresses'], ['messages', `Messages${me.unread ? ` (${me.unread})` : ''}`], ['details', 'Your details']] as [Tab, string][]).map(([k, n]) => <button type="button" key={k} className="tab" aria-pressed={tab === k} onClick={() => setTab(k)}>{n}</button>)}<button type="button" className="tab" onClick={() => void api('POST', '/auth/logout', {}).then(() => { set({ me: { user: null }, cart: [], wishlist: [] }, 'load'); say('You’re signed out'); })}>Sign out</button></div>
      <div style={{ maxWidth: '46rem' }}>{tab === 'orders' ? <Orders /> : tab === 'addresses' ? <Addresses /> : tab === 'messages' ? <Messages /> : <Details />}</div></div>
  );
}
function useLoad<T>(path: string) { const [data, setData] = useState<T | null>(null), [error, setError] = useState(''); const load = () => api<T>('GET', path).then(setData).catch((e: Error) => setError(e.message)); useEffect(() => { void load(); }, []);   /* eslint-disable-line */
  return { data, load, wait: error ? <p className="note bad" role="alert">{error}</p> : <div className="bone" style={{ height: '10rem' }} /> }; }
function Orders() {
  const { data, wait } = useLoad<OrderView[]>('/me/orders'); if (!data) return wait;
  if (!data.length) return <div className="empty" style={{ paddingTop: '1rem' }}><p className="t3">No orders yet.</p><p className="quiet">When you buy something, you can follow it from here.</p></div>;
  return <ul className="extras">{data.map((o) => <li key={o.id} className="extra" style={{ gridTemplateColumns: '1fr auto' }}><div><Link className="link" href={`/order/?id=${o.id}`}><b>{o.number}</b></Link><p className="small quiet">{o.lines.map((l) => l.name).join(', ')}</p><p className="small">{STATUS[o.status]}, {when(o.createdAt)}</p></div><span className="num">{money(o.total)}</span></li>)}</ul>;
}
function Addresses() {
  const { data, load, wait } = useLoad<SavedAddress[]>('/me/addresses'), [adding, setAdding] = useState(false), [value, setValue] = useState(BLANK), [errors, setErrors] = useState<Record<string, string>>({}); if (!data) return wait;
  const save = async (e: FormEvent) => { e.preventDefault(); const v = check(addressSchema, value); if (v.errors) { setErrors(v.errors); return focusFirstError(); } try { await api('POST', '/me/addresses', v.data); setAdding(false); setValue(BLANK); setErrors({}); void load(); } catch (x) { say((x as Error).message); } };
  return <>{!data.length && !adding && <p className="quiet">You haven’t saved an address.</p>}<ul className="extras">{data.map((a) => <li key={a.id} className="extra" style={{ gridTemplateColumns: '1fr auto' }}><span>{a.data.name}<br /><span className="small quiet">{[a.data.line1, a.data.city, a.data.postcode, countryName(a.data.country)].join(', ')}</span></span><button type="button" className="link small" aria-label={`Remove ${a.data.line1}`} onClick={() => void api('DELETE', `/me/addresses/${a.id}`).then(load)}>Remove</button></li>)}</ul>
    {adding ? <form className="form" style={{ marginTop: '1.5rem' }} noValidate onSubmit={save}><AddressFields value={value} set={setValue} errors={errors} /><div className="acts"><button className="btn">Save address</button><button type="button" className="btn line" onClick={() => setAdding(false)}>Cancel</button></div></form> : <button type="button" className="btn line" style={{ marginTop: '1.5rem' }} onClick={() => setAdding(true)}>Add an address</button>}</>;
}
function Messages() {
  const { data, wait } = useLoad<{ id: string; title: string; href: string; readAt: string | null; at: string }[]>('/me/notifications');
  useEffect(() => { if (data?.some((n) => !n.readAt)) void api('POST', '/me/notifications/read', {}).then(() => refreshMe()); }, [data]);
  if (!data) return wait; if (!data.length) return <p className="quiet">Nothing yet. Order updates and stock alerts arrive here.</p>;
  return <ul className="extras">{data.map((n) => <li key={n.id} className="extra" style={{ gridTemplateColumns: '1fr auto' }}><Link className="link" href={n.href} style={{ fontWeight: n.readAt ? 400 : 600 }}>{n.title}</Link><span className="small quiet">{when(n.at)}</span></li>)}</ul>;
}
function Details() {
  const u = useStore((s) => s.me!.user!);
  const name = useForm(async (d) => { await api('PATCH', '/me', { name: d.name }); await refreshMe(); say('Name saved'); });
  const pw = useForm(async (d) => { const v = check(password, d.next); if (v.errors) throw invalid({ next: v.errors._! }); await api('POST', '/me/password', { current: d.current, next: d.next }); say('Password changed. Other devices are signed out.'); });
  return <div style={{ display: 'grid', gap: '3rem', maxWidth: '26rem' }}><form className="form" noValidate onSubmit={name.submit} key={u.name}><h2 className="t3">Name</h2><p className="small quiet">Your email is {u.email}.</p><Field label="Name" name="name" defaultValue={u.name} autoComplete="name" error={name.errors.name} />{name.alert}<button className="btn" disabled={name.busy}>Save name</button></form>
    <form className="form" noValidate onSubmit={pw.submit}><h2 className="t3">Password</h2><Field label="Current password" name="current" type="password" autoComplete="current-password" error={pw.errors.current} /><Field label="New password" name="next" type="password" autoComplete="new-password" hint="At least 10 characters" error={pw.errors.next} />{pw.alert}<button className="btn" disabled={pw.busy}>Change password</button></form></div>;
}
export function ResetPassword() {
  const router = useRouter(), f = useForm(async (d) => { const v = check(password, d.password); if (v.errors) throw invalid({ password: v.errors._! }); await api('POST', '/auth/reset', { token: new URLSearchParams(location.search).get('token') ?? '', password: d.password }); await refreshMe(true); say('Password changed'); router.push('/account/'); });
  if (!hasApi) return <NoServer what="Accounts aren’t open yet." />;
  return <div className="wrap panel" style={{ maxWidth: '110rem' }}><form className="form" style={{ maxWidth: '26rem' }} noValidate onSubmit={f.submit}><Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters" error={f.errors.password ?? f.errors.token} />{f.alert}<button className="btn" disabled={f.busy}>Save password</button></form></div>;
}
