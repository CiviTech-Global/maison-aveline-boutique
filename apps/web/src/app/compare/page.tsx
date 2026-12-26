import type { Metadata } from 'next';
import { Compare } from '@/components/compare';
export const metadata: Metadata = { title: 'Compare', robots: { index: false } };
export default () => <div className="light sheetpage"><div className="wrap pagehead"><h1 className="t0">Side by side</h1></div><Compare /></div>;
