import type { Metadata } from 'next';
import { Order } from '@/components/order';
export const metadata: Metadata = { title: 'Your order', robots: { index: false } };
export default () => <div className="light sheetpage"><Order /></div>;
