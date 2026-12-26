import type { Metadata } from 'next';
import Link from 'next/link';
import { products } from '@noire/shared';
import { Pic } from '@/components/product';
export const metadata: Metadata = { title: 'About NOIRÉ', description: 'What NOIRÉ sells, why most of it is black, and what the red mark is for.' };
export default () => <>
  <div className="wrap pagehead split2"><h1 className="t0">About us</h1><p className="lead">A shop for people who dress as if the room were already dark.</p></div>
  <div className="wrap house">
    <figure><Pic name="folds" alt="Soft black folds, lit from one side" sizes="(min-width:62rem) 48vw, 100vw" eager /></figure>
    <section><h2 className="t1">Mostly black</h2><p>Black is the hardest colour to sell on a screen, because all you see is the shape. So we start with the shape. If a coat only works in a good light, it doesn’t get made.</p><Link className="link" href="/outerwear/">See the coats</Link></section>
    <section className="left"><h2 className="t1">One red mark</h2><p>The accent on the last letter of our name is the only decoration we allow ourselves. You’ll find it set into the lid of the Monolith bag, and you’ll see it every time a page opens on this site.</p><Link className="link" href="/shop/monolith-bag/">See the bag</Link></section>
    <figure className="right"><Pic name="object" alt="The Monolith bag, a faceted black block with a steel handle, on black stone" sizes="(min-width:62rem) 48vw, 100vw" /></figure>
    <figure><Pic name="shadowman" alt="A figure in a loose black set leaning on a white wall beside a long shadow" sizes="(min-width:62rem) 48vw, 100vw" /></figure>
    <section><h2 className="t1">Not much of it</h2><p>There are {products.length} pieces in the shop. {products.filter((p) => p.limited).length} of them are limited editions, which means one small run and no second one. Every page says plainly whether a piece runs close, straight or enormous.</p><Link className="link" href="/limited/">See the limited editions</Link></section>
  </div>
</>;
