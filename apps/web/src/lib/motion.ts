/** GSAP and ScrollTrigger, fetched only by the parts of a page that are scrubbed by the scroll bar. */
let ready: Promise<typeof import('gsap').gsap> | null = null;
export const motion = () => (ready ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); return gsap; }));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** People who save data, or whose line is very slow, get pictures instead of film. Browsers often call a good line "3g", so that isn't a reason. */
export function thrifty() { const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !!c && (!!c.saveData || /2g$/.test(c.effectiveType ?? '')); }
