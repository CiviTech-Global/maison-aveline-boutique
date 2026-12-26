import type { Metadata } from 'next';
import { CATEGORIES, COLLECTIONS, productById, products } from '@noire/shared';

import { Card } from '@/components/product';
import { ProductPage, Reviews } from '@/components/product-page';
import { Rail, Recent } from '@/components/shelves';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productById((await params).id)!, img = `${process.env.NEXT_PUBLIC_SITE}/media/p/${p.finishes[0]!.shots[0]!.key}.jpg`;
  return { title: p.name, description: `${p.line} ${p.description}`, openGraph: { title: p.name, description: p.line, images: [{ url: img, width: 800, height: 1067, alt: p.name }] } };
}
export default async function Page({ params }: Props) {
  const p = productById((await params).id)!, c = CATEGORIES.find((x) => x.id === p.category)!, story = COLLECTIONS.find((x) => x.products.includes(p.id)), worn = p.goesWith.map((id) => productById(id)!);
  const similar = products.filter((x) => x.category === p.category && x.id !== p.id && (p.dept === 'all' || x.dept === p.dept || x.dept === 'all') && !p.goesWith.includes(x.id)).slice(0, 8);
  return <><ProductPage p={p} />
    <section className="wrap section twocol worn"><h2 className="t2">Wear it with</h2><div className="grid">{worn.map((x) => <Card key={x.id} p={x} sizes="(min-width:62rem) 20vw, 50vw" />)}</div></section>
    <Reviews p={p} />
    {similar.length > 2 && <Rail title={`More ${c.name.toLowerCase()}`} items={similar} more={story ? [`/collections/${story.id}/`, `From the collection ${story.name}`] : [`/${c.id}/`, 'See all']} />}
    <Recent except={p.id} /></>;
}
