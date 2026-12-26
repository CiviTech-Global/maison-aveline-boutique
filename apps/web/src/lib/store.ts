'use client';
import { useSyncExternalStore } from 'react';
import { parseSku, policy, productById, type Line } from '@noire/shared';
import { api, hasApi, type Live, type Me, type ShopConfig } from './api';

// One small store. What belongs to the visitor (bag, wishlist, recently viewed) is kept in localStorage
// and, once they sign in, mirrored to their account. What belongs to the shop (session, live prices) is fetched.
interface Saved { cart: Line[]; wishlist: string[]; recent: string[]; compare: string[]; promo: string }
export interface State extends Saved { ready: boolean; me: Me | null; config: ShopConfig | null; live: Live | null; liveFailed: boolean; bagOpen: boolean; searchOpen: boolean; toast: { id: number; text: string } | null }

const KEY = 'noire.v1';
export const MAX_COMPARE = 4;
const EMPTY: State = { cart: [], wishlist: [], recent: [], compare: [], promo: '', ready: false, me: null, config: null, live: null, liveFailed: false, bagOpen: false, searchOpen: false, toast: null };
let state = EMPTY;
const subs = new Set<() => void>();

function clean(raw: unknown): Saved {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Saved>;
  const ids = (a: unknown) => (Array.isArray(a) ? [...new Set(a.filter((x): x is string => typeof x === 'string' && !!productById(x)))] : []);
  const cart = new Map<string, number>();
  for (const l of Array.isArray(r.cart) ? r.cart : []) if (l && parseSku(String(l.sku)) && Number.isInteger(l.qty) && l.qty > 0) cart.set(l.sku, Math.min(policy.maxPerLine, (cart.get(l.sku) ?? 0) + l.qty));
  return { cart: [...cart].map(([sku, qty]) => ({ sku, qty })), wishlist: ids(r.wishlist), recent: ids(r.recent).slice(0, 8), compare: ids(r.compare).slice(0, MAX_COMPARE), promo: typeof r.promo === 'string' ? r.promo.slice(0, 24) : '' };
}
const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return clean({}); } };

// Edits to the bag or wishlist count as unsent until the account has them, even across a reload.
// While something is unsent, this device is right and the saved copy is out of date.
const UNSENT = `${KEY}.unsent`;
let edits = 0, syncTimer: ReturnType<typeof setTimeout> | undefined;
const mark = (on: boolean) => { try { if (on) localStorage.setItem(UNSENT, '1'); else localStorage.removeItem(UNSENT); } catch { /* private mode */ } };
const unsent = () => { try { return localStorage.getItem(UNSENT) === '1'; } catch { return edits > 0; } };
function sync() {
  if (syncTimer === undefined) return;
  clearTimeout(syncTimer); syncTimer = undefined;
  if (!state.me?.user) return;
  const at = edits;                       // keepalive lets this finish even if the page is closing
  void api('PUT', '/me/saved', { cart: state.cart, wishlist: state.wishlist }, {}, true).then(() => { if (edits === at) mark(false); }).catch(() => {});
}
/** `edit`: the visitor did it, so keep it and send it. `load`: it came from storage or the account, so only show it. */
export function set(patch: Partial<State>, how: 'edit' | 'load' = 'edit') {
  state = { ...state, ...patch };
  if (['cart', 'wishlist', 'recent', 'compare', 'promo'].some((k) => k in patch)) {
    const { cart, wishlist, recent, compare, promo } = state;
    try { localStorage.setItem(KEY, JSON.stringify({ cart, wishlist, recent, compare, promo })); } catch { /* private mode: keep in memory */ }
    if (hasApi && how === 'edit' && ('cart' in patch || 'wishlist' in patch)) { edits++; mark(true); clearTimeout(syncTimer); syncTimer = setTimeout(sync, 400); }
  }
  subs.forEach((f) => f());
}
export const get = () => state;
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => pick(state), () => pick(EMPTY));
}

export async function refreshLive() { if (hasApi) try { set({ live: await api<Live>('GET', '/catalog/live'), liveFailed: false }); } catch { set({ liveFailed: true }); } }
export async function refreshMe(merge = false) {
  if (!hasApi) return;
  let me: Me;
  try { me = await api<Me>('GET', '/me'); } catch { if (!state.me) set({ me: { user: null } }); return; }
  set({ me });
  try {                                   // trouble with the saved bag must not look like being signed out
    if (!me.user) mark(false);
    else if (unsent() && !merge) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 0); }
    else {
      const at = edits, remote = clean(await api('GET', '/me/saved'));
      // At sign-in, combine this device's bag with the saved one. Otherwise the account is the truth.
      if (edits !== at) merge = true;       // something was added while this was loading
      const cart = new Map(remote.cart.map((l) => [l.sku, l.qty]));
      if (merge) for (const l of state.cart) cart.set(l.sku, Math.max(l.qty, cart.get(l.sku) ?? 0));
      set({ cart: [...cart].map(([sku, qty]) => ({ sku, qty })).slice(0, 30), wishlist: merge ? [...new Set([...remote.wishlist, ...state.wishlist])] : remote.wishlist }, merge ? 'edit' : 'load');
    }
  } catch { /* keep this device's bag */ }
}
let booted = false;
export function boot() {
  if (booted) return; booted = true;
  set({ ...read(), ready: true }, 'load');
  addEventListener('storage', (e) => { if (e.key === KEY) set(read(), 'load'); });     // keep tabs in step
  addEventListener('pagehide', sync);
  if (hasApi) { void refreshLive(); void refreshMe(); void api<ShopConfig>('GET', '/config').then((config) => set({ config })).catch(() => {}); }
}

let toastId = 0;
export const say = (text: string) => { const id = ++toastId; set({ toast: { id, text } }); setTimeout(() => { if (state.toast?.id === id) set({ toast: null }); }, 3200); };

export function addToBag(sku: string, qty = 1, open = true) {
  const had = state.cart.find((l) => l.sku === sku), n = Math.min(policy.maxPerLine, (had?.qty ?? 0) + qty);
  if (had && n === had.qty) say(`You can order up to ${policy.maxPerLine} of each piece`);
  set({ cart: had ? state.cart.map((l) => (l.sku === sku ? { sku, qty: n } : l)) : [...state.cart, { sku, qty: n }], ...(open ? { bagOpen: true } : {}) });
}
export const setQty = (sku: string, qty: number) => set({ cart: qty < 1 ? state.cart.filter((l) => l.sku !== sku) : state.cart.map((l) => (l.sku === sku ? { sku, qty: Math.min(policy.maxPerLine, qty) } : l)) });
export function toggleWish(id: string) { const on = state.wishlist.includes(id); set({ wishlist: on ? state.wishlist.filter((x) => x !== id) : [...state.wishlist, id] }); say(on ? 'Removed from your wishlist' : 'Saved to your wishlist'); }
export function toggleCompare(id: string) {
  const on = state.compare.includes(id);
  if (!on && state.compare.length === MAX_COMPARE) return say(`You can compare ${MAX_COMPARE} pieces at a time`);
  set({ compare: on ? state.compare.filter((x) => x !== id) : [...state.compare, id] });
}
export const remember = (id: string) => { if (state.ready && state.recent[0] !== id) set({ recent: [id, ...state.recent.filter((x) => x !== id)].slice(0, 8) }); };

export const priceIn = (live: Live | null) => (sku: string) => live?.variants[sku]?.[0];
/** null means unknown: no API here, or it hasn't answered. The page then makes no claim about stock. */
export const stockIn = (live: Live | null, sku: string): number | null => (live ? live.variants[sku]?.[1] ?? 0 : null);
