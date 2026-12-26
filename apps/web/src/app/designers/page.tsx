import type { Metadata } from 'next';
import Link from 'next/link';
import { products, STUDIOS } from '@noire/shared';
import { Pic } from '@/components/product';
import { hasApi } from '@/lib/api';
export const metadata: Metadata = { title: 'Designers', description: 'The four studios behind NOIRÉ, and an open call for independent designers.' };
export default () => <>
  <div className="wrap pagehead split2"><h1 className="t0">Designers</h1><p className="lead">Everything here comes out of four small studios under one roof. They don’t always agree, which helps.</p></div>
  <div className="wrap rooms">{STUDIOS.map((s, i) => <Link key={s.id} href={`/${s.id}/`} className={`roomlink${s.id === 'object' ? ' wide' : ''}`}><span className="frame"><Pic name={s.picture.key} alt={s.picture.alt} sizes="(min-width:62rem) 48vw, 100vw" eager={i === 0} /></span><h2 className="t1">{s.name}</h2><p className="tagline">{s.line}</p><p>{s.text}</p><p className="small quiet">{products.filter((p) => p.studio === s.id).length} pieces</p></Link>)}</div>
  <section className="crimson opencall" style={{ marginTop: 'var(--section)' }}><div className="wrap"><h2 className="t0">Your name here</h2><div><p className="lead">We want to sell work by independent designers next to our own. If you make clothes, shoes, bags or jewellery in small numbers, tell us what you make and where we can see it.</p>{hasApi ? <Link className="btn" href="/contact/?topic=designer">Show us your work</Link> : <p>This copy of the site can’t send messages yet, so the open call starts when the full shop opens.</p>}</div></div></section>
</>;
