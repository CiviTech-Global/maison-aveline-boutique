import type { Product } from '@noire/shared';

const range = (from: number, step: number, n: number) => Array.from({ length: n }, (_, i) => String(Math.round((from + step * i) * 10) / 10));
const TABLES = {
  women: { title: 'Women, French sizes', rows: [['Size', '34', '36', '38', '40', '42', '44'], ['Letter', 'XS', 'S', 'M', 'M', 'L', 'L'], ['Bust, cm', ...range(80, 4, 6)], ['Waist, cm', ...range(62, 4, 6)], ['Hip, cm', ...range(88, 4, 6)]] },
  men: { title: 'Men, French sizes', rows: [['Size', '46', '48', '50', '52', '54', '56'], ['Letter', 'S', 'M', 'M', 'L', 'XL', 'XL'], ['Chest, cm', ...range(92, 4, 6)], ['Waist, cm', ...range(80, 4, 6)]] },
  letters: { title: 'Signal, unisex letter sizes', rows: [['Size', 'XS', 'S', 'M', 'L', 'XL'], ['Chest, cm', ...range(84, 7, 5)], ['Back length, cm', ...range(66, 2, 5)]] },
  shoes: { title: 'Shoes and boots, European sizes', rows: [['Size', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'], ['Foot, cm', ...range(23, .66, 10)]] },
  ring: { title: 'Rings, French sizes', rows: [['Size', '50', '52', '54', '56', '58', '60'], ['Inside, mm', '15.9', '16.6', '17.2', '17.8', '18.5', '19.1']] },
};
export const guideFor = (p: Product): (keyof typeof TABLES) | null => (p.options.length < 2 || p.category === 'accessories' ? null : p.category === 'footwear' ? 'shoes' : p.category === 'jewelry' ? 'ring' : p.category === 'streetwear' ? 'letters' : p.dept === 'men' ? 'men' : 'women');
export const SizeTable = ({ kind }: { kind: keyof typeof TABLES }) => {
  const t = TABLES[kind];
  return <div className="tablewrap" tabIndex={0} role="group" aria-label={t.title}><table className="data"><caption>{t.title}</caption><thead><tr>{t.rows[0]!.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{t.rows.slice(1).map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i} className="num">{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody></table></div>;
};
