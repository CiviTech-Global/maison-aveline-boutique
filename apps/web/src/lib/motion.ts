export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** People who asked their browser to save data. Its guess at the line's speed ("2g", "3g") is too often wrong to act on. */
export const savesData = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
