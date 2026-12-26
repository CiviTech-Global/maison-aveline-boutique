'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { money, productById } from '@noire/shared';
import { calm } from '@/lib/motion';
import { priceIn, useStore } from '@/lib/store';
import { Shot } from './product';

const Scene = dynamic(() => import('./vitrine-scene'), { ssr: false });
const IDS = ['monolith-bag', 'spine-collar', 'visor', 'ripple-cuff', 'shard-ring'];
class Fallback extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }; static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn('3D view unavailable', e); this.props.onFail(); } render() { return this.state.failed ? null : this.props.children; }
}
const canDraw = () => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } };

/** Five objects among steel rods. The stills stay in place wherever 3D can't run. */
export function Vitrine() {
  const [at, setAt] = useState(0), [near, setNear] = useState(false), [live, setLive] = useState(false), [failed, setFailed] = useState(false), host = useRef<HTMLDivElement>(null);
  const p = productById(IDS[at]!)!, prices = useStore((s) => s.live), price = priceIn(prices)(`${p.id}.${p.finishes[0]!.id}.${p.options[0]!.id}`) ?? p.options[0]!.price;
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { io.disconnect(); if (canDraw()) setNear(true); else setFailed(true); } }, { rootMargin: '250% 0px' }); io.observe(host.current!); return () => io.disconnect(); }, []);
  return (
    <section className="vitrine steel" data-state={failed ? 'failed' : live ? 'live' : 'wait'}>
      <div className={`glass${live && !failed ? ' live' : ''}`} ref={host}><Shot p={p} finish={p.finishes[0]!.id} sizes="70vw" decorative={live} />
        {near && !failed && <Fallback onFail={() => setFailed(true)}><Scene id={p.id} finish={p.finishes[0]!} still={calm()} onReady={() => setLive(true)} onLost={() => setFailed(true)} /></Fallback>}</div>
      <div className="wrap">
        <div><h2 className="t1" style={{ lineHeight: .96 }}>Drawn, not<br />photographed</h2></div><div />
        <div className="foot"><div className="about"><p className="tagline">{p.line}</p><p className="num"><b>{p.name}</b>, {money(price)}</p><Link className="btn" href={`/shop/${p.id}/${p.has3d ? '?view=3d' : ''}`}>Take a closer look</Link></div>
          <div className="which" role="group" aria-label="Objects">{IDS.map((id, i) => <button type="button" key={id} aria-pressed={i === at} onClick={() => setAt(i)}>{productById(id)!.name}</button>)}</div></div>
      </div>
    </section>
  );
}
