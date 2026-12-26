import type { Metadata } from 'next';
import { Contact } from '@/components/contact';
export const metadata: Metadata = { title: 'Contact', description: 'Ask about a size, an order or a return, or show us your work.' };
export default () => <div className="light sheetpage"><div className="wrap pagehead split2"><h1 className="t0">Write to us</h1><p className="lead">Ask about a size, an order or a return. If you design things, show us.</p></div><Contact /></div>;
