'use client';
import { useEffect, useState } from 'react';
import { refreshLive, useStore } from '@/lib/store';
import { Slash } from './icons';

/** When this piece goes on sale, or undefined if it already has. The server enforces the same time. */
export const useOpening = (id: string) => useStore((s) => s.live?.drops[id]);

const two = (n: number) => String(n).padStart(2, '0');
export function Timer({ at }: { at: string }) {
  const end = new Date(at).getTime(), [now, setNow] = useState(() => Date.now()), left = Math.max(0, Math.ceil((end - now) / 1000));
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!left) void refreshLive(); }, [left]);
  const d = Math.floor(left / 86400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60, s = left % 60;
  return <span className="timer num" role="timer" aria-label={`Opens in ${d ? `${d} days, ` : ''}${h} hours and ${m} minutes`}><Slash />Opens in {d > 0 && `${d}d `}{two(h)}:{two(m)}:{two(s)}</span>;
}
