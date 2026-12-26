import { ACCENT, HEIGHT, LETTERS, WIDTH } from '@/lib/wordmark';

const P = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5.5 5.5" /></>, bag: <><path d="M4.5 9h15l-1 12h-13z" /><path d="M8 12V3.500h8V12" /></>, heart: <path d="M12 20.5 3.5 12V6.500L7 4l5 4 5-4 3.5 2.500V12z" />,
  user: <><path d="M8 3.500h8v7H8z" /><path d="M4 21v-3.500l4-3h8l4 3V21" /></>, close: <path d="m5 5 14 14M19 5 5 19" />, right: <path d="M3 12h18m-6-6 6 6-6 6" />, left: <path d="M21 12H3m6-6-6 6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />, minus: <path d="M5 12h14" />, cube: <><path d="m12 3 8 4.500v9L12 21l-8-4.500v-9z" /><path d="m4 7.5 8 4.5 8-4.500M12 12v9" /></>, versus: <path d="M4 5h6v14H4zM14 5h6v14h-6z" />,
};
export const Icon = ({ name }: { name: keyof typeof P }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="miter" aria-hidden="true">{P[name]}</svg>;
const Mark = () => <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} fill="currentColor" aria-hidden="true"><path className="letters" d={LETTERS} fillRule="evenodd" /><path className="accent" d={ACCENT} /></svg>;
export const Wordmark = () => <span className="wordmark"><Mark /></span>;
export const Footmark = () => <div className="footmark"><Mark /></div>;
export const Slash = () => <i className="slash" aria-hidden="true" />;
/** Ratings are counted in accents. */
export function Stars({ value, label }: { value: number; label?: string }) {
  return <span className="stars" role="img" aria-label={label ?? `${value} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <svg key={n} className={value >= n - .25 ? 'on' : ''} viewBox="0 0 24 19"><path d="M10.5 1.500H22L13.5 17.500H2z" /></svg>)}</span>;
}
