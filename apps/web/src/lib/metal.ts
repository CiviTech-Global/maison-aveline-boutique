// What the product viewer and the vitrine share: the light, and how metal is finished. Only ever loaded together with three.js.
import { Color, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, Scene, type Object3D, type Texture, type WebGLRenderer } from 'three';
import type { Finish } from '@noire/shared';

/** A dark room with long strips of light and a bright ceiling. Polished metal is only ever a picture of its room. */
export function room(gl: WebGLRenderer): Texture {
  const s = new Scene(); s.background = new Color(.05, .05, .055);
  const box = (w: number, h: number, at: [number, number, number], r: number, g = r, b = r) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(r, g, b), side: DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); s.add(m); };
  box(1.6, 10, [-6, 2, 4], 13); box(.9, 10, [6.5, 1, 2], 10); box(9, 5, [0, 8, 0], 4.5); box(14, 3.4, [0, 4.6, -8], 1.5); box(14, 14, [0, -7, 0], .5, .5, .52); box(.5, 7, [1.6, 0, 9], 5); box(2.6, .5, [-3.4, -2.8, 7], 1.6, .01, .05);
  const pm = new PMREMGenerator(gl), t = pm.fromScene(s, .012).texture; pm.dispose(); s.traverse((n) => { const m = n as Mesh; m.geometry?.dispose(); (m.material as MeshBasicMaterial | undefined)?.dispose(); });
  return t;
}

/** Fine brushed lines, worked out in the shader from the position on the bar, so no texture has to be fetched. */
function brush(m: MeshStandardMaterial) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float line(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { vec2 q = vec2(vAt.x * .22 + vAt.z * .05, (vAt.y + vAt.z * .3) * 30.); float w = fwidth(q.y); roughnessFactor = clamp(roughnessFactor + (line(q) + .5 * line(q * vec2(2., 2.3)) - .75) * .13 * (1. - smoothstep(.6, 2., w)), .05, 1.); }`);
  };
}
/** Collects the named materials of a model, once each. */
export function finish(root: Object3D) {
  const mats = new Map<string, MeshStandardMaterial>();
  root.traverse((n) => { const m = (n as Mesh).material as MeshStandardMaterial | undefined; if (m?.name && !mats.has(m.name)) { mats.set(m.name, m); m.envMapIntensity = 1.15; if (m.name === 'Steel' || m.name === 'Arm') brush(m); } });
  return mats;
}
export function paint(mats: Map<string, MeshStandardMaterial>, f: Finish) { for (const [name, hex] of Object.entries(f.model ?? {})) mats.get(name)?.color.set(hex); }
export function scrap(root: Object3D) { root.traverse((n) => { const m = n as Mesh; m.geometry?.dispose(); (m.material as MeshStandardMaterial | undefined)?.dispose(); }); }
