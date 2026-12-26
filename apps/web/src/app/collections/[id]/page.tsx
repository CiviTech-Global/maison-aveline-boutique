import type { Metadata } from 'next';
import Link from 'next/link';
import { COLLECTIONS, collectionById, productById } from '@noire/shared';
import { Card, Pic } from '@/components/product';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => COLLECTIONS.map((c) => ({ id: c.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const c = collectionById((await params).id)!; return { title: c.name, description: `${c.line} ${c.text}` }; }
const TONE: Record<string, string> = { 'loud-silence': 'light', alloy: 'steel', 'red-room': 'crimson' };
export default async function Page({ params }: Props) {
  const c = collectionById((await params).id)!, next = COLLECTIONS[(COLLECTIONS.indexOf(c) + 1) % COLLECTIONS.length]!, ps = c.products.map((id) => productById(id)!), half = Math.ceil(ps.length / 2);
  const [a, b, d] = c.pictures, cards = (list: typeof ps) => <div className="grid duo">{list.map((p) => <Card key={p.id} p={p} morph sizes="(min-width:62rem) 24vw, 50vw" />)}</div>;
  return <>
    <section className="collhead"><Pic name={a!.key} alt={a!.alt} sizes="100vw" eager /><div className="wrap"><h1 className="t0">{c.name}</h1><div><p className="tagline">{c.line}</p><p style={{ marginTop: '1rem' }}>{c.text}</p></div></div></section>
    <div className={TONE[c.id] ?? ''} style={{ paddingBottom: 'var(--section)' }}>
      <section className="wrap spread"><div className="sheet"><Pic name={b!.key} alt={b!.alt} sizes="(min-width:62rem) 46vw, 100vw" /></div>{cards(ps.slice(0, half))}</section>
      {ps.length > half && <section className="wrap spread flip"><div className="sheet"><Pic name={d!.key} alt={d!.alt} sizes="(min-width:62rem) 46vw, 100vw" /></div>{cards(ps.slice(half))}</section>}
    </div>
    <Link className="nextcoll" href={`/collections/${next.id}/`} style={{ marginTop: 0 }}><span className="wrap"><span>Next room</span><b className="t0">{next.name}</b></span></Link>
  </>;
}
