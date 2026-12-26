'use client';
import Link from 'next/link';
import { money, type Product } from '@noire/shared';
import { Timer } from './opening';
import { useFrom } from './product';

function Row({ p }: { p: Product }) {
  const { now, soldOut, opens } = useFrom(p);
  return <li><Link href={`/shop/${p.id}/`}><b>{p.name}</b><span className="num">{money(now)}</span><span className="small quiet">{opens ? <Timer at={opens} /> : soldOut ? 'Sold out' : p.line}</span></Link></li>;
}
export const DropList = ({ items }: { items: Product[] }) => <ul className="droplist">{items.map((p) => <Row key={p.id} p={p} />)}</ul>;
