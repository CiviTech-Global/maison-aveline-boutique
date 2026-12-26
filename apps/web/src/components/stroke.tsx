'use client';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';

/** One stroke of the accent uncovers each new page. Product pages are left out, because there the photograph itself travels. */
export function Stroke() {
  const path = usePathname(), first = useRef(path), n = useRef(0), last = useRef(path);
  if (last.current !== path) { last.current = path; n.current++; }
  const product = /\/shop\/[^/]+\/$/.test(path);
  return n.current && !product && (n.current > 0 || first.current !== path) ? <div className="stroke" key={n.current} aria-hidden="true" /> : null;
}
