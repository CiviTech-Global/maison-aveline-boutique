'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Collection } from '@noire/shared';
import { calm } from '@/lib/motion';
import { Icon } from './icons';
import { Pic } from './product';

const VERTEX = 'attribute vec2 p; varying vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
// The next picture arrives along the slant of the accent. Near the edge both pictures are dragged along it, and the edge itself is a thin red line.
const FRAGMENT = `precision highp float; varying vec2 v; uniform sampler2D a, b; uniform vec2 ra, rb, res; uniform float t, dir;
vec2 cover(vec2 u, vec2 r) { float s = res.x / res.y, i = r.x / r.y; vec2 k = s > i ? vec2(1., i / s) : vec2(s / i, 1.); return (u - .5) * k + vec2(.5, .5 + (1. - k.y) * .4); }
float noise(float x) { return fract(sin(x * 91.7) * 43758.5); }
void main() {
  float s = res.x / res.y, lean = .587 / s, x = dir > 0. ? v.x : 1. - v.x, w = (x - (v.y - .5) * lean * dir + lean) / (1. + 2. * lean), e = 1. - t * 1.5 + .25, d = w - e;
  float strip = floor(v.y * 26. + v.x * s * 15.2 * 1.), pull = exp(-abs(d) * 7.) * sin(t * 3.14159);
  vec2 along = vec2(.507, .862) * pull * (.09 + .07 * noise(strip));
  vec3 A = texture2D(a, cover(v + along, ra)).rgb, B = texture2D(b, cover(v - along * .8, rb)).rgb;
  float c = smoothstep(-.002, .002, d); vec3 o = mix(A, B, c); o = mix(o, vec3(.81, 0., .12), smoothstep(.009, .004, abs(d)) * step(.001, t) * step(t, .999)); gl_FragColor = vec4(o, 1.); }`;

type Gl = { show(i: number, dir: number): void; stop(): void };
/** A few lines of plain WebGL. The pictures it uses are the ones already on the page. */
async function curtain(canvas: HTMLCanvasElement, images: HTMLImageElement[]): Promise<Gl | null> {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return null;
  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; }, prog = gl.createProgram()!; gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n), textures: (WebGLTexture | undefined)[] = [], sizes: [number, number][] = []; gl.uniform1i(u('a'), 0); gl.uniform1i(u('b'), 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const load = async (i: number) => { if (textures[i]) return true; const img = images[i]!; img.loading = 'eager'; await img.decode(); const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, x); textures[i] = t; sizes[i] = [img.naturalWidth, img.naturalHeight]; return true; };
  let from = 0, to = 0, raf = 0, turn = 0;
  const draw = (t: number, dir: number) => { const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)), h = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 1.5)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); gl.uniform2f(u('res'), w, h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textures[from]!); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textures[to]!); gl.uniform2f(u('ra'), ...sizes[from]!); gl.uniform2f(u('rb'), ...sizes[to]!); gl.uniform1f(u('t'), t); gl.uniform1f(u('dir'), dir); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  await load(0); draw(0, 1); const ro = new ResizeObserver(() => draw(0, 1)); ro.observe(canvas);
  return {
    show(i, dir) { const mine = ++turn; void load(i).then(() => { if (mine !== turn) return; cancelAnimationFrame(raf); from = to; to = i; const t0 = performance.now(), step = (now: number) => { const k = Math.min(1, (now - t0) / 1150), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; draw(e, dir); if (k < 1) raf = requestAnimationFrame(step); else { from = to; } }; raf = requestAnimationFrame(step); }).catch(() => {}); },
    stop() { cancelAnimationFrame(raf); ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

export function Campaigns({ items }: { items: Collection[] }) {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), gl = useRef<Gl | null>(null), [at, setAt] = useState(0), c = items[at]!;
  useEffect(() => {
    if (calm()) return; const el = root.current!; let gone = false;
    const io = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) return; io.disconnect(); void curtain(canvas.current!, [...el.querySelectorAll('img')]).then((g) => { if (!g) return; if (gone) return g.stop(); gl.current = g; el.classList.add('gl'); }).catch(() => {}); }, { rootMargin: '200px' });
    io.observe(el); return () => { gone = true; io.disconnect(); el.classList.remove('gl'); gl.current?.stop(); gl.current = null; };
  }, []);
  const go = (d: number) => { const n = (at + d + items.length) % items.length; setAt(n); gl.current?.show(n, d); };
  return (
    <section className="camp" ref={root} aria-roledescription="carousel" aria-label="Collections">
      {items.map((x, i) => <div key={x.id} hidden={i !== at && i !== 0} style={{ position: 'absolute', inset: 0, visibility: i === at ? 'visible' : 'hidden' }}><Pic name={x.pictures[0]!.key} alt={i === at ? x.pictures[0]!.alt : ''} sizes="100vw" className="fill" /></div>)}
      <canvas key="c" ref={canvas} aria-hidden="true" />
      <div className="wrap"><div className="words" aria-live="polite"><h2 className="t0" key={c.id}><span>{c.name}</span></h2><p className="lead">{c.line}</p><Link className="btn" href={`/collections/${c.id}/`}>See {c.products.length} pieces</Link></div>
        <div className="campnav"><button type="button" className="icon" aria-label="Previous collection" onClick={() => go(-1)}><Icon name="left" /></button><button type="button" className="icon" aria-label="Next collection" onClick={() => go(1)}><Icon name="right" /></button></div></div>
    </section>
  );
}
