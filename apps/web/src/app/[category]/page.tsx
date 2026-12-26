import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { EDITS, editById, STUDIOS } from '@noire/shared';
import { Listing, Unfiltered } from '@/components/catalogue';

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => EDITS.map((e) => ({ category: e.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const e = editById((await params).category)!; return { title: e.name, description: e.blurb }; }
export default async function Page({ params }: Props) {
  const e = editById((await params).category)!, studio = STUDIOS.some((s) => s.id === e.id);
  return <><div className="wrap pagehead split2"><h1 className="t0">{e.name}</h1><div><p className="lead">{e.blurb}</p>{studio && <p style={{ marginTop: '1rem' }}><Link className="link" href="/designers/">All four studios</Link></p>}</div></div><Suspense fallback={<Unfiltered edit={e.id} />}><Listing edit={e.id} /></Suspense></>;
}
