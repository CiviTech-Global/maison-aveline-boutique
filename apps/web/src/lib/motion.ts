/** GSAP and ScrollTrigger, fetched only by the parts of a page that are scrubbed by the scroll bar. */
let ready: Promise<typeof import('gsap').gsap> | null = null;
export const motion = () => (ready ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); return gsap; }));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** People who asked their browser to save data. Its guess at the line's speed ("2g", "3g") is too often wrong to act on. */
export const savesData = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
