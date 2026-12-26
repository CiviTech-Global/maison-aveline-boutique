'use client';
import Link from 'next/link';
import { money, productById, STUDIOS, type Product } from '@noire/shared';
import { toggleCompare, useStore } from '@/lib/store';
import { Shot, useFrom } from './product';

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const Price = ({ p }: { p: Product }) => { const { now, soldOut } = useFrom(p); return <><b className="num">{money(now)}</b>{soldOut && <span className="now">, sold out</span>}</>; };
const Rating = ({ p }: { p: Product }) => { const { rating } = useFrom(p); return <>{rating ? `${rating[0]} out of 5, from ${rating[1]}` : 'No reviews yet'}</>; };

export function Compare() {
  const ids = useStore((s) => s.compare), ready = useStore((s) => s.ready), live = useStore((s) => s.live);
  if (!ready) return <div className="wrap"><div className="bone" style={{ height: '24rem' }} /></div>;
  if (!ids.length) return <div className="wrap"><div className="empty"><p className="t3">Nothing to compare yet.</p><p className="quiet">Press the two bars on any piece and it will turn up here, next to the others.</p><Link className="btn" href="/shop/">See everything</Link></div></div>;
  const ps = ids.map((id) => productById(id)!), labels = [...new Set(ps.flatMap((p) => p.details.map(([k]) => k)))].filter((k) => ps.filter((p) => p.details.some(([x]) => x === k)).length > 1 || ps.length === 1);
  const rows: [string, (p: Product) => React.ReactNode][] = [
    ['Price', (p) => <Price p={p} />], ['Studio', (p) => STUDIOS.find((s) => s.id === p.studio)!.name], ['Material', (p) => p.material], ['Colours', (p) => p.finishes.map((f) => f.name).join(', ')], ['Shape', (p) => p.cut], ['Sizes', (p) => (p.options.length > 1 ? p.options.map((o) => o.label).join(', ') : 'One size')], ['Fit', (p) => p.fit],
    ...labels.map((k): [string, (p: Product) => React.ReactNode] => [k, (p) => p.details.find(([x]) => x === k)?.[1] ?? <span className="quiet">Not listed</span>]), ['Care', (p) => p.care], ['Edition', (p) => (p.limited ? 'Limited, not repeated' : 'Regular')], ...(live ? [['Reviews', (p: Product) => <Rating p={p} />] as [string, (p: Product) => React.ReactNode]] : []),
  ];
  return <div className="wrap"><div className="tablewrap" tabIndex={0} role="group" aria-label="Comparison"><table className="versus" style={{ '--n': ps.length } as React.CSSProperties}><thead><tr><th scope="col"><span className="sr">Detail</span></th>{ps.map((p) => <th key={p.id} scope="col"><Link href={`/shop/${p.id}/`}><span className="plate"><Shot p={p} finish={p.finishes[0]!.id} sizes="24vw" decorative /></span><b>{p.name}</b></Link><button type="button" className="link small" aria-label={`Remove ${p.name}`} onClick={() => toggleCompare(p.id)}>Remove</button></th>)}</tr></thead>
    <tbody>{rows.map(([name, show]) => <tr key={name}><th scope="row">{cap(name)}</th>{ps.map((p) => <td key={p.id}>{show(p)}</td>)}</tr>)}</tbody></table></div></div>;
}
