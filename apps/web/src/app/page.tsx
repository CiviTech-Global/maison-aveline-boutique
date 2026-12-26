import Link from 'next/link';
import { COLLECTIONS, isNew, money, policy, products, STUDIOS } from '@noire/shared';
import { Campaigns } from '@/components/campaigns';
import { DropList } from '@/components/drop-list';
import { Flight } from '@/components/flight';
import { IndexList, type Entry } from '@/components/index-list';
import { Pic } from '@/components/product';
import { Vitrine } from '@/components/vitrine';
import { Wall } from '@/components/wall';
import { HEADSTART, UPRIGHT } from '@/lib/film';
import { asset } from '@/lib/media';

// The width of each line in ems, measured in the display face, so that every line fills the page exactly.
const SHOUT = [['Wear it', 2.265, 0], ['like an', 2.127, 0], ['alarm', 1.928, 0]] as const;
const INDEX: Entry[] = [
  { href: '/outerwear/', name: 'Outerwear', note: 'Coats with real shoulders, and shearling', picture: 'cape' }, { href: '/dresses/', name: 'Dresses', note: 'Satin, jersey and some laces', picture: 'gown' }, { href: '/tailoring/', name: 'Tailoring', note: 'Suits that stand up straight', picture: 'wall' },
  { href: '/separates/', name: 'Tops and skirts', note: 'Plus one very large pair of trousers', picture: 'liquid' }, { href: '/streetwear/', name: 'Streetwear', note: 'Unisex, and generous', picture: 'alarm' }, { href: '/footwear/', name: 'Footwear', note: 'Heels, boots and a loafer', picture: 'lunge' },
  { href: '/bags/', name: 'Bags', note: 'One of them is a building', picture: 'object' }, { href: '/accessories/', name: 'Accessories', note: 'Glasses, gloves, hats and scarves', picture: 'glasses' }, { href: '/jewelry/', name: 'Jewellery', note: 'Metal, mostly sharp', picture: 'spine' },
];

export default function Home() {
  const fresh = products.filter(isNew).filter((p) => !p.drop).slice(0, 10), drops = products.filter((p) => p.drop);
  return <>
    <link rel="preload" as="image" type="image/avif" href={asset('/media/walk/w-keys.avif')} media="(min-aspect-ratio: 9/10) and (prefers-reduced-motion: no-preference)" /><link rel="preload" as="image" type="image/avif" href={asset('/media/walk/t-keys.avif')} media={`${UPRIGHT} and (prefers-reduced-motion: no-preference)`} />
    <script dangerouslySetInnerHTML={{ __html: HEADSTART }} />
    <Flight />

    <section className="crimson shout"><div className="wrap">
      <h2>{SHOUT.map(([line, w, from], i) => <span key={line} style={{ '--w': w, '--i': i, '--from': from } as React.CSSProperties}>{line} </span>)}</h2>
      <div className="shoutfoot"><p className="lead">NOIRÉ sells clothes, shoes and objects to people who don’t mind being looked at. Big coats, sharp suits, loud leather, and five things in metal that we drew ourselves.</p></div>
    </div></section>

    <Wall items={fresh} />

    <section className="drop"><Pic name="object" alt="The Monolith bag, a faceted black block with a steel handle, on wet black stone" sizes="100vw" />
      <div className="wrap"><div><h2 className="t0">The drop</h2><p className="lead" style={{ marginTop: '1.5rem' }}>Five pieces, each made once. When a size is gone, it’s gone.</p></div><DropList items={drops} /></div></section>

    <Vitrine />
    <Campaigns items={COLLECTIONS} />

    <section className="section"><div className="wrap"><h2 className="sr">Departments</h2><IndexList items={INDEX} /></div></section>

    <section className="light" style={{ marginTop: 'var(--section)', paddingBlock: 'var(--section)' }}><div className="wrap">
      <div className="pagehead split2" style={{ paddingTop: 0 }}><h2 className="t0">Four studios</h2><p className="lead">Form cuts, Armour shines, Signal shouts and Object sits very still. All of it is designed in house.</p></div>
      <div className="rooms">{STUDIOS.map((s) => <Link key={s.id} href={`/${s.id}/`} className={`roomlink${s.id === 'object' ? ' wide' : ''}`}><span className="frame"><Pic name={s.picture.key} alt={s.picture.alt} sizes="(min-width:62rem) 48vw, 100vw" /></span><h3 className="t1">{s.name}</h3><p className="tagline">{s.line}</p></Link>)}</div>
    </div></section>

    <section className="crimson opencall"><div className="wrap"><h2 className="t0">Your name here</h2><div><p className="lead">We’re looking for independent designers who work in small numbers and want a loud room to show in.</p><Link className="btn" href="/designers/">Read the open call</Link></div></div></section>
    <section className="wrap terms" aria-label="Service"><p><b>Free standard delivery</b> on orders from {money(policy.delivery[0].freeFrom)}.</p><p><b>{policy.returnsDays} days</b> to change your mind.</p><p><b>A person answers</b> when you <Link className="link" href="/contact/">write to us</Link> about a size.</p></section>
  </>;
}
