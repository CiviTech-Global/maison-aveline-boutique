'use client';
import { useId, type InputHTMLAttributes } from 'react';
import type { z } from 'zod';
import { policy } from '@noire/shared';

export function Field({ label, error, hint, ...rest }: { label: string; error?: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <label className="field"><span>{label}</span>{hint && <span className="small quiet" id={`${id}h`} style={{ fontWeight: 400 }}>{hint}</span>}<input className="input" aria-invalid={!!error} aria-describedby={[error && `${id}e`, hint && `${id}h`].filter(Boolean).join(' ') || undefined} {...rest} />{error && <span className="err" id={`${id}e`}>{error}</span>}</label>;
}
/** Checks a form with the same schema the server uses. Returns either data or a message per field. */
export function check<T extends z.ZodType>(schema: T, value: unknown): { data: z.infer<T>; errors: null } | { data: null; errors: Record<string, string> } {
  const r = schema.safeParse(value); if (r.success) return { data: r.data, errors: null };
  const errors: Record<string, string> = {}; for (const i of r.error.issues) errors[i.path.join('.') || '_'] ??= i.message; return { data: null, errors };
}
export const focusFirstError = () => requestAnimationFrame(() => document.querySelector<HTMLElement>('main [aria-invalid=true]')?.focus());
const region = new Intl.DisplayNames('en', { type: 'region' });
export const countryName = (c: string) => region.of(c) ?? c;
export const BLANK = { name: '', line1: '', line2: '', city: '', region: '', postcode: '', country: policy.shipsTo[0] as string, phone: '' };
export type AddressForm = typeof BLANK;
export function AddressFields({ value, set, errors, prefix = '' }: { value: AddressForm; set: (v: AddressForm) => void; errors: Record<string, string>; prefix?: string }) {
  const f = (k: keyof AddressForm) => ({ value: value[k], error: errors[prefix + k], name: k, onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ ...value, [k]: e.target.value }) });
  return <><Field label="Full name" autoComplete="name" {...f('name')} /><Field label="Street address" autoComplete="address-line1" {...f('line1')} /><Field label="Apartment, floor or company (optional)" autoComplete="address-line2" {...f('line2')} />
    <div className="pairs"><Field label="City" autoComplete="address-level2" {...f('city')} /><Field label="State or region (optional)" autoComplete="address-level1" {...f('region')} /><Field label="Postcode or ZIP" autoComplete="postal-code" {...f('postcode')} />
      <label className="field"><span>Country</span><select className="input" name="country" autoComplete="country" value={value.country} onChange={(e) => set({ ...value, country: e.target.value })}>{policy.shipsTo.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}</select></label></div>
    <Field label="Phone" type="tel" autoComplete="tel" hint="Only for the courier" {...f('phone')} /></>;
}
export const NoServer = ({ what }: { what: string }) => <div className="wrap"><div className="empty"><p className="t3">{what}</p><p className="quiet">This copy of the shop is for browsing. You can save a wishlist and build a bag, and they stay on this device.</p><a className="btn" href={`${process.env.NEXT_PUBLIC_BASE ?? ''}/new/`}>See what’s new</a></div></div>;
