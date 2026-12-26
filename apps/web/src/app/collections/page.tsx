import type { Metadata } from 'next';
import Link from 'next/link';
import { COLLECTIONS } from '@noire/shared';
import { Pic } from '@/components/product';
export const metadata: Metadata = { title: 'Collections', description: `${COLLECTIONS.map((c) => c.name).join(', ')}.` };
export default () => <><div className="wrap pagehead split2"><h1 className="t0">Collections</h1><p className="lead">Four rooms. Each one has its own light, and its own reason to be loud.</p></div>
  <div className="wrap rooms">{COLLECTIONS.map((c, i) => <Link key={c.id} href={`/collections/${c.id}/`} className={`roomlink${i === 3 ? ' wide' : ''}`}><span className="frame"><Pic name={c.pictures[i === 1 ? 1 : 0]!.key} alt={c.pictures[i === 1 ? 1 : 0]!.alt} sizes="(min-width:62rem) 48vw, 100vw" eager={i === 0} /></span><h2 className="t1">{c.name}</h2><p>{c.line}</p><p className="small quiet">{c.season}, {c.products.length} pieces</p></Link>)}</div></>;
