import type { MetadataRoute } from 'next';
import { COLLECTIONS, EDITS, products } from '@noire/shared';
export const dynamic = 'force-static';
export default (): MetadataRoute.Sitemap => ['/', '/shop/', '/collections/', '/about/', '/designers/', '/help/', '/contact/', '/credits/', ...EDITS.map((e) => `/${e.id}/`), ...COLLECTIONS.map((c) => `/collections/${c.id}/`), ...products.map((p) => `/shop/${p.id}/`)].map((p) => ({ url: process.env.NEXT_PUBLIC_SITE + p }));
