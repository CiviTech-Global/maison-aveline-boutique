'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** Native modal dialog driven by a prop. The browser handles focus, Escape and the backdrop. */
export function Modal({ open, onClose, label, className, children }: { open: boolean; onClose: () => void; label: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) { d.showModal(); document.documentElement.style.overflow = 'hidden'; }
    if (!open && d.open) d.close();
    return () => { document.documentElement.style.overflow = ''; };
  }, [open]);
  return <dialog ref={ref} className={className} aria-label={label} data-lenis-prevent onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>{children}</dialog>;
}
