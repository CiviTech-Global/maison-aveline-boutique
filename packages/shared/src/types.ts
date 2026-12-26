export type Dept = 'women' | 'men' | 'all';
export type Category = 'outerwear' | 'dresses' | 'tailoring' | 'separates' | 'streetwear' | 'footwear' | 'bags' | 'accessories' | 'jewelry';
export type Tone = 'Black' | 'Crimson' | 'White' | 'Silver' | 'Graphite' | 'Burgundy' | 'Brown' | 'Green';
export type Material = 'Leather' | 'Patent' | 'Wool' | 'Satin' | 'Jersey' | 'Cotton' | 'Nylon' | 'Faux fur' | 'Shearling' | 'Metal' | 'Velvet';
/** The four rooms NOIRÉ designs in. They are the house's own lines, not outside designers. */
export type StudioId = 'form' | 'armour' | 'signal' | 'object';

export interface Shot {
  /** Name of the picture in studio/photos.mjs and of its files under /media/p. */
  key: string;
  /** What this view shows, said after the product's name: "worn, from the front". */
  view: string;
}
export interface Finish {
  id: string;
  name: string;
  /** Colour chip shown to shoppers. */
  swatch: string;
  /** Colour family, for filtering. */
  tone: Tone;
  shots: Shot[];
  /** Material colours for the 3D viewer, by material name. */
  model?: Record<string, string>;
}
export interface Option {
  id: string;
  label: string;
  /** List price in cents. The database price wins once the API is connected. */
  price: number;
}
export interface Product {
  id: string;
  name: string;
  dept: Dept;
  category: Category;
  studio: StudioId;
  /** One line, for cards and previews. */
  line: string;
  description: string;
  /** Year and month it joined the shop. */
  released: string;
  material: Material;
  /** What the options vary: "Size", or undefined when there is only one. */
  optionName?: string;
  options: Option[];
  finishes: Finish[];
  /** Made in small numbers and not restocked. */
  limited?: boolean;
  /** Belongs to the experimental part of the shop. */
  avant?: boolean;
  /** Released as a drop. When it opens is set in Admin and enforced by the server. */
  drop?: boolean;
  has3d?: boolean;
  /** How it sits on the body, in one word, for comparing pieces. */
  cut: 'Close' | 'Straight' | 'Oversized' | 'Fixed';
  fit: string;
  /** Material and construction. */
  details: [label: string, value: string][];
  care: string;
  goesWith: string[];
}
export interface Collection {
  id: string; name: string; season: string; line: string; text: string;
  /** Pictures from the editorial set, in the order they appear. */
  pictures: { key: string; alt: string }[];
  products: string[];
}
export interface Studio { id: StudioId; name: string; line: string; text: string; picture: { key: string; alt: string } }
