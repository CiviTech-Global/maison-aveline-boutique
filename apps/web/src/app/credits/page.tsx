import type { Metadata } from 'next';
import credits from '@/lib/credits.json';
export const metadata: Metadata = { title: 'Photography', description: 'The photographers whose pictures appear on this site.' };
export default () => <div className="light sheetpage"><div className="wrap pagehead split2"><h1 className="t0">Photography</h1><p className="lead">These photographers published their work on Unsplash, where anyone may use it. We changed the colours so the pictures sit together. Thank you.</p></div>
  <div className="wrap prose"><ul className="credits">{credits.map((c) => <li key={c.by}><a className="link" href={c.page} target="_blank" rel="noopener noreferrer nofollow">{c.by}</a></li>)}</ul><p>The building in the opening sequence, the Monolith bag, the visor and the Alloy jewellery are our own 3D work.</p></div></div>;
