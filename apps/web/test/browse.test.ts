import { describe, expect, it } from 'vitest';
import { editById } from '@noire/shared';
import { browse, near, NO_FILTERS, readFilters, search, writeFilters } from '../src/lib/browse';

const ids = (q: string) => search(q).map((p) => p.id);
describe('search', () => {
  it('puts the obvious answer first', () => {
    expect(ids('monolith')[0]).toBe('monolith-bag'); expect(ids('signal trench')[0]).toBe('signal-trench'); expect(ids('manta')[0]).toBe('manta-jacket'); expect(ids('red scarf')[0]).toBe('fringe-scarf');
  });
  it('folds accents', () => { expect(ids('MONOLÍTH')[0]).toBe('monolith-bag'); expect(ids('vísor')[0]).toBe('visor'); });
  it('understands everyday words and slips', () => {
    expect(ids('heels')).toContain('stem-pump'); expect(ids('sweatshirt')).toContain('alarm-hoodie'); expect(ids('handbag')).toContain('monolith-bag'); expect(ids('sunglasses')).toContain('visor'); expect(ids('bracelet')[0]).toBe('ripple-cuff');
    expect(ids('crimsn dress')).toContain('arterial-gown'); expect(ids('dresses')).toContain('lattice-dress'); expect(ids('necklace')[0]).toBe('spine-collar'); expect(ids('experimental')).toContain('manta-jacket');
  });
  it('keeps men and women apart', () => {
    expect(search('men’s coat').length).toBeGreaterThan(3); expect(search('men’s coat').every((p) => p.dept !== 'women')).toBe(true); expect(search('womens coat').every((p) => p.dept !== 'men')).toBe(true);
  });
  it('returns nothing for nonsense, and never throws', () => { for (const q of ['zzzz', '', '   ', '(((', '\\', 'coat zzzz']) expect(ids(q)).toEqual([]); });
  it('allows one slip only', () => { expect(near('velvet', 'velevt')).toBe(true); expect(near('velvet', 'vlevte')).toBe(false); expect(near('zip', 'zap')).toBe(false); });
});
describe('filters', () => {
  it('survive a trip through the address bar', () => {
    const f = { ...NO_FILTERS, q: 'long', category: 'outerwear' as const, dept: 'men' as const, tones: ['Crimson' as const, 'Graphite' as const], materials: ['Wool' as const], sizes: ['48', '50'], min: 200, max: 2000, limited: true, inStock: true, sort: 'price-up' as const };
    expect(readFilters(new URLSearchParams(writeFilters(f)))).toEqual(f); expect(writeFilters(NO_FILTERS)).toBe('');
  });
  it('ignore tampering', () => expect(readFilters(new URLSearchParams('category=x&colour=Puce,Crimson&min=-5&sort=drop&for=dogs&size=<b>,38'))).toEqual({ ...NO_FILTERS, tones: ['Crimson'], sizes: ['38'] }));
  it('narrow and sort within a page', () => {
    const men = browse({ ...NO_FILTERS, category: 'outerwear', sort: 'price-up' }, null, editById('men')!.has), cost = men.map((p) => p.options[0]!.price);
    expect(men.length).toBeGreaterThan(4); expect(cost).toEqual([...cost].sort((a, b) => a - b));
    expect(browse({ ...NO_FILTERS, tones: ['Crimson'], sizes: ['36'] }, null).every((p) => p.options.some((o) => o.id === '36'))).toBe(true);
    expect(browse({ ...NO_FILTERS, sort: 'newest' }, null)[0]!.released).toBe('2026-12');
  });
  it('use live prices and stock when there are any', () => {
    const live = { variants: { 'fringe-scarf.crimson.one': [100, 0] as [number, number], 'velvet-gloves.black.m': [26000, 2] as [number, number] }, ratings: {}, sold: {}, drops: {} };
    expect(browse({ ...NO_FILTERS, category: 'accessories', inStock: true }, live).map((p) => p.id)).toEqual(['velvet-gloves']);
    expect(browse({ ...NO_FILTERS, category: 'accessories', inStock: true, sizes: ['s'] }, live)).toEqual([]);
    expect(browse({ ...NO_FILTERS, sort: 'price-up' }, live)[0]!.id).toBe('fringe-scarf');
  });
});
