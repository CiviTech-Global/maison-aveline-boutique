import type { Metadata } from 'next';
import { Checkout } from '@/components/checkout';
export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export default () => <div className="light sheetpage"><div className="wrap pagehead"><h1 className="t1">Checkout</h1></div><Checkout /></div>;
