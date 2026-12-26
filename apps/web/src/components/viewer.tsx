'use client';
import { useEffect, useRef, useState } from 'react';
import type { Product } from '@noire/shared';
import { asset } from '@/lib/media';
import { Icon } from './icons';
import { Shot } from './product';
import type { Stage, View } from './viewer-scene';

/** Shows a still first, swaps in the live model when it's ready, and keeps the still if 3D isn't possible. */
export function Viewer({ p, finish, view, idle = false, sizes = '60vw', zoom = false }: { p: Product; finish: string; view: View; idle?: boolean; sizes?: string; zoom?: boolean }) {
  const host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), [state, setState] = useState<'wait' | 'load' | 'live' | 'failed'>('wait');
  const f = p.finishes.find((x) => x.id === finish) ?? p.finishes[0]!, latest = useRef({ f, view }); latest.current = { f, view };

  useEffect(() => {
    let gone = false; setState('wait');
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return; io.disconnect(); setState('load');
      void import('./viewer-scene').then((m) => gone ? null : m.createStage({
        canvas: canvas.current!, model: asset(`/3d/${p.id}.glb`), finish: latest.current.f, view: latest.current.view, idle, lift: zoom ? 104 : 0, still: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onReady: () => { if (!gone) setState('live'); }, onLost: () => { if (!gone) setState('failed'); },
      })).then((s) => { if (!s) return; if (gone) return s.dispose(); stage.current = s; s.paint(latest.current.f); }).catch((e) => { console.warn('3D view unavailable', e); if (!gone) setState('failed'); });
    }, { rootMargin: '300px' });
    io.observe(host.current!);
    return () => { gone = true; io.disconnect(); stage.current?.dispose(); stage.current = null; };
  }, [p.id, idle]);
  useEffect(() => { stage.current?.paint(f); }, [f]);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } stage.current?.look(view); }, [view]);

  return (
    <div ref={host} className={`viewer${state === 'live' ? ' live' : ''}`} data-state={state}>
      <Shot p={p} finish={f.id} sizes={sizes} className="still" decorative={state === 'live'} />
      {/* A canvas keeps its WebGL context for life, so each model gets a new one. */}
      <canvas key={p.id} ref={canvas} tabIndex={state === 'live' ? 0 : -1} role="img" aria-label={`3D model of ${p.name} in ${f.name}. Drag, or use the arrow keys, to turn it.`} hidden={state === 'failed'}
        onKeyDown={(e) => { const d = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key]; if (d) { e.preventDefault(); stage.current?.turn(d[0]!, d[1]!); } if (e.key === '+' || e.key === '=') stage.current?.zoom(.8); if (e.key === '-') stage.current?.zoom(1.25); }} />
      {state === 'load' && <p className="state" role="status">Loading the model</p>}
      {state === 'failed' && <p className="state" role="status">3D isn’t available in this browser, so here is a still.</p>}
      {zoom && state === 'live' && <div className="zoomers"><button type="button" className="icon" aria-label="Zoom in" onClick={() => stage.current?.zoom(.8)}><Icon name="plus" /></button><button type="button" className="icon" aria-label="Zoom out" onClick={() => stage.current?.zoom(1.25)}><Icon name="minus" /></button></div>}
    </div>
  );
}
