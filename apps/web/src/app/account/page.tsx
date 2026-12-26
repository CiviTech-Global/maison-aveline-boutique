import type { Metadata } from 'next';
import { Account } from '@/components/account';
export const metadata: Metadata = { title: 'Your account', robots: { index: false } };
export default () => <div className="light sheetpage"><div className="wrap pagehead"><h1 className="t1">Your account</h1></div><Account /></div>;
