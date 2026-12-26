import type { Metadata } from 'next';
import { Suspense } from 'react';
import { products } from '@noire/shared';
import { Listing, Unfiltered } from '@/components/catalogue';
export const metadata: Metadata = { title: 'Everything in the shop', description: 'Outerwear, dresses, tailoring, streetwear, shoes, bags, accessories and jewellery from NOIRÉ.' };
export default () => <><div className="wrap pagehead split2"><h1 className="t0">Everything</h1><p className="lead">All {products.length} pieces, on one very long wall.</p></div><Suspense fallback={<Unfiltered />}><Listing /></Suspense></>;
