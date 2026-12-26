'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CATEGORIES } from '@noire/shared';
import { hasApi } from '@/lib/api';
import { boot, set, useStore } from '@/lib/store';
import { BagDrawer } from './bag';
import { Modal } from './dialog';
import { Icon, Slash, Wordmark } from './icons';
import { Pic } from './product';
import { SearchDialog } from './search';
import { Tray } from './shelves';
import { Stroke } from './stroke';

const Count = ({ n, what }: { n: number; what: string }) => (n ? <span className="count num" key={n}>{n}<span className="sr"> {what}</span></span> : null);
const LINKS = [['/women/', 'Women'], ['/men/', 'Men'], ['/new/', 'New arrivals'], ['/collections/', 'Collections'], ['/designers/', 'Designers']] as const;
const GIANTS = [['/women/', 'Women', 'red-scarf'], ['/men/', 'Men', 'shadowman'], ['/streetwear/', 'Streetwear', 'alarm'], ['/avant-garde/', 'Avant-garde', 'manta'], ['/drops/', 'Drops', 'object'], ['/collections/', 'Collections', 'liquid'], ['/designers/', 'Designers', 'interval']] as const;

export function Header() {
  const [moved, setMoved] = useState(false), [menu, setMenu] = useState(false), [look, setLook] = useState<string>(GIANTS[0][2]), path = usePathname();
  const items = useStore((s) => s.cart.reduce((n, l) => n + l.qty, 0)), wishes = useStore((s) => s.wishlist.length), unread = useStore((s) => s.me?.unread ?? 0), user = useStore((s) => s.me?.user);
  const over = path === '/';                                  // the front page starts under the header
  useEffect(() => { const f = () => setMoved(scrollY > (over ? innerHeight * .4 : 8)); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [over]);
  useEffect(() => setMenu(false), [path]);
  return (
    <header className={`bar${over ? ' over' : ''}${moved ? ' moved' : ''}`}>
      <div className="wrap">
        <div className="nav"><button type="button" className="menubtn" aria-haspopup="dialog" aria-label="Open menu" onClick={() => setMenu(true)}><Slash /><b>Menu</b></button><nav className="nav" aria-label="Main">{LINKS.map(([href, name]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{name}</Link>)}</nav></div>
        <Link href="/" className="mark" aria-label="NOIRÉ, home"><Wordmark /></Link>
        <div className="tools">
          <button type="button" className="icon" aria-label="Search" onClick={() => set({ searchOpen: true })}><Icon name="search" /></button>
          <Link className="icon hide-s" href="/wishlist/" aria-label="Wishlist"><Icon name="heart" /><Count n={wishes} what="saved" /></Link>
          {hasApi && <Link className="icon hide-s" href="/account/" aria-label={user ? 'Your account' : 'Sign in'}><Icon name="user" /><Count n={unread} what="new messages" /></Link>}
          <button type="button" className="icon" aria-label="Bag" onClick={() => set({ bagOpen: true })}><Icon name="bag" /><Count n={items} what="in your bag" /></button>
        </div>
      </div>
      <Modal open={menu} onClose={() => setMenu(false)} label="Menu" className="atlas">
        <header><Wordmark /><button type="button" className="icon" aria-label="Close menu" onClick={() => setMenu(false)}><Icon name="close" /></button></header>
        <nav aria-label="Menu" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false); }}>
          <ul className="giants">{GIANTS.map(([href, name, pic]) => <li key={href}><Link href={href} onPointerEnter={() => setLook(pic)} onFocus={() => setLook(pic)}>{name}</Link></li>)}</ul>
          <div className="atlasside"><ul>{CATEGORIES.filter((c) => c.id !== 'streetwear').map((c) => <li key={c.id}><Link href={`/${c.id}/`}>{c.name}</Link></li>)}<li><Link href="/new/">New arrivals</Link></li><li><Link href="/limited/">Limited editions</Link></li></ul>
            <ul className="quiet"><li><Link href="/wishlist/">Wishlist{wishes ? ` (${wishes})` : ''}</Link></li>{hasApi && <li><Link href="/account/">{user ? 'Your account' : 'Sign in'}</Link></li>}<li><Link href="/help/">Delivery and returns</Link></li><li><Link href="/about/">About NOIRÉ</Link></li><li><Link href="/contact/">Contact</Link></li></ul></div>
          <div className="atlaspic" aria-hidden="true">{menu && <Pic key={look} name={look} alt="" sizes="34vw" eager />}</div>
        </nav>
      </Modal>
    </header>
  );
}
function Toast() { const t = useStore((s) => s.toast); return <div role="status">{t && <p className="toast" key={t.id}>{t.text}</p>}</div>; }

export function Shell() {
  const path = usePathname();
  useEffect(boot, []);
  // Eased wheel scrolling, only for a mouse and only for people who haven't asked for less motion.
  useEffect(() => {
    if (!matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    let stop = () => {}, gone = false;
    void import('lenis').then(({ default: Lenis }) => { if (gone) return; const l = new Lenis({ autoRaf: true, lerp: .11, anchors: true }); stop = () => l.destroy(); });
    return () => { gone = true; stop(); };
  }, [path]);
  return <><Stroke /><Tray /><BagDrawer /><SearchDialog /><Toast /></>;
}
