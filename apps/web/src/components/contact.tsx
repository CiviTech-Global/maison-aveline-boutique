'use client';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { supportRequest, TOPICS } from '@noire/shared';
import { api, hasApi, type ApiFailure } from '@/lib/api';
import { useStore } from '@/lib/store';
import { check, Field, focusFirstError } from './form';

export function Contact() {
  const user = useStore((s) => s.me?.user), [email, setEmail] = useState(''), [name, setName] = useState(''), [errors, setErrors] = useState<Record<string, string>>({}), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false), [topic, setTopic] = useState('sizing');
  useEffect(() => { const t = new URLSearchParams(location.search).get('topic'); if (t && t in TOPICS) setTopic(t); }, []);
  useEffect(() => { if (user) { setEmail((e) => e || user.email); setName((n) => n || user.name); } }, [user]);
  if (!hasApi) return <div className="wrap panel"><p className="note">This copy of the shop is for browsing, so messages can’t be sent from here yet.</p><p className="quiet">Most questions about sizes, delivery and returns are answered on the <Link className="link" href="/help/">help page</Link>.</p></div>;
  if (sent) return <div className="wrap panel"><p className="note" role="status">Thank you. We have your message and we’ll answer by email.</p></div>;
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setProblem(''); const v = check(supportRequest, Object.fromEntries(new FormData(e.currentTarget)));
    if (v.errors) { setErrors(v.errors); return focusFirstError(); } setErrors({}); setBusy(true);
    try { await api('POST', '/support', v.data); setSent(true); } catch (x) { const f = x as ApiFailure; setErrors(f.fields); setProblem(f.message); } finally { setBusy(false); }
  };
  return <div className="wrap panel"><form className="form" noValidate onSubmit={send}>
    <Field label="Name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} /><Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
    <label className="field"><span>What is it about?</span><select className="input" name="topic" key={topic} defaultValue={topic}>{Object.entries(TOPICS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><Field label="Order number (optional)" name="order" placeholder="NR-10001" maxLength={20} error={errors.order} />
    <label className="field"><span>Message</span><textarea className="input" name="body" rows={6} maxLength={4000} aria-invalid={!!errors.body} aria-describedby={errors.body ? 'body-e' : undefined} />{errors.body && <span className="err" id="body-e">{errors.body}</span>}</label>
    <div role="alert">{problem && <p className="note bad">{problem}</p>}</div><div><button className="btn" disabled={busy}>Send message</button></div></form></div>;
}
