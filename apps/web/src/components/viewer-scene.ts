// The 3D stage. Loaded only when a viewer is on screen, so three.js never weighs on the rest of the shop.
import { Box3, DirectionalLight, NeutralToneMapping, PerspectiveCamera, Scene, Spherical, Vector3, WebGLRenderer, type Object3D } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Finish } from '@noire/shared';
import { finish, paint, room, scrap } from '@/lib/metal';

export type View = 'whole' | 'front' | 'side' | 'detail';
export interface Stage { paint(f: Finish): void; look(v: View): void; zoom(k: number): void; turn(dx: number, dy: number): void; dispose(): void }
interface Options { canvas: HTMLCanvasElement; model: string; finish: Finish; view: View; idle: boolean; still: boolean; lift: number; onReady(): void; onLost(): void }

export async function createStage(o: Options): Promise<Stage> {
  const phone = matchMedia('(max-width: 48rem)').matches;
  const gl = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  // Adaptive quality: fewer pixels on small or modest hardware, and again below if frames run long.
  let dpr = Math.min(devicePixelRatio, phone || (navigator.hardwareConcurrency ?? 8) <= 4 ? 1.5 : 2);
  gl.setPixelRatio(dpr); gl.toneMapping = NeutralToneMapping; gl.toneMappingExposure = 1.05;
  const scene = new Scene(), cam = new PerspectiveCamera(26, 1, .1, 400);
  const key = (x: number, z: number) => { const l = new DirectionalLight(0xffffff, 1.1); l.position.set(x, 9, z); scene.add(l); }; key(-7, 9); key(8, -9);
  scene.environment = room(gl);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const root: Object3D = (await loader.loadAsync(o.model)).scene;
  const box = new Box3().setFromObject(root), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3());
  root.position.sub(mid); scene.add(root);
  const half = size.y / 2, wide = Math.hypot(size.x, size.z) / 2;

  const mats = finish(root);
  let dirty = true;

  const controls = new OrbitControls(cam, o.canvas);
  Object.assign(controls, { enablePan: false, enableZoom: false, enableDamping: true, dampingFactor: .08, minPolarAngle: .35, maxPolarAngle: Math.PI - .35, rotateSpeed: .9, autoRotate: o.idle && !o.still, autoRotateSpeed: 1.1 });
  o.canvas.style.touchAction = 'pan-y';                 // a vertical swipe still scrolls the page
  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { controls.autoRotate = false; flight = null; });

  // `lift` keeps the model clear of controls laid over the bottom of the canvas.
  const fit = () => { const v = (cam.fov * Math.PI) / 360, h = o.canvas.clientHeight || 1; return Math.max((half / Math.tan(v)) * (h / Math.max(h * .5, h - o.lift)), wide / (Math.tan(v) * cam.aspect)) * 1.2; };
  const shape = () => { const w = o.canvas.clientWidth || 1, h = o.canvas.clientHeight || 1; gl.setSize(w, h, false); cam.aspect = w / h; if (o.lift) cam.setViewOffset(w, h, 0, o.lift / 2, w, h); cam.updateProjectionMatrix(); };
  type Pose = { s: Spherical; t: Vector3 };
  const pose = (v: View): Pose => {
    const d = fit(), at = (theta: number, phi: number, k: number, y = 0): Pose => ({ s: new Spherical(d * k, phi, theta), t: new Vector3(0, y, 0) });
    switch (v) {
      case 'front': return at(0, 1.42, 1); case 'side': return at(Math.PI / 2, 1.45, 1); case 'detail': return at(-.35, 1.3, .5, half * (mats.has('Shell') ? .1 : .28)); default: return at(.55, 1.28, 1.04);
    }
  };
  const place = ({ s, t }: Pose) => { controls.target.copy(t); cam.position.setFromSpherical(s).add(t); controls.update(); dirty = true; };
  let flight: { from: Pose; to: Pose; at: number } | null = null, view = o.view, k = 1;
  const now = (): Pose => ({ s: new Spherical().setFromVector3(cam.position.clone().sub(controls.target)), t: controls.target.clone() });

  const resize = () => { const w = o.canvas.clientWidth, h = o.canvas.clientHeight; if (!w || !h) return; const old = fit(); shape(); const p = now(); p.s.radius *= fit() / old; place(p); };
  shape(); place(pose(view));
  const ro = new ResizeObserver(resize); ro.observe(o.canvas);
  let seen = true; const io = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; }); io.observe(o.canvas);
  const lost = (e: Event) => { e.preventDefault(); o.onLost(); }; o.canvas.addEventListener('webglcontextlost', lost);

  let slow = 0, last = 0;
  gl.setAnimationLoop((t) => {
    if (!seen || document.hidden) { last = 0; return; }
    if (flight) {
      const p = Math.min(1, (t - flight.at) / 900), e = 1 - (1 - p) ** 4, { from, to } = flight;
      let turn = (to.s.theta - from.s.theta) % (2 * Math.PI); if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI;
      place({ s: new Spherical(from.s.radius + (to.s.radius - from.s.radius) * e, from.s.phi + (to.s.phi - from.s.phi) * e, from.s.theta + turn * e), t: from.t.clone().lerp(to.t, e) });
      if (p === 1) flight = null;
    } else controls.update();
    if (!dirty) { last = 0; return; }
    dirty = false; gl.render(scene, cam);
    if (last && t - last > 40) { if (++slow > 12 && dpr > 1) { dpr = Math.max(1, dpr - .5); gl.setPixelRatio(dpr); resize(); slow = 0; } } last = t;
  });

  const stage: Stage = {
    paint(f) {
      paint(mats, f);
      dirty = true;
    },
    look(v) { controls.autoRotate = false; view = v; k = 1; const to = pose(v); if (o.still) place(to); else flight = { from: now(), to, at: performance.now() }; },
    zoom(d) { k = Math.min(1.25, Math.max(.4, k * d)); controls.autoRotate = false; const to = now(); to.s.radius = Math.min(fit() * 1.3, Math.max(fit() * .38, to.s.radius * d)); if (o.still) place(to); else flight = { from: now(), to, at: performance.now() - 450 }; },
    turn(dx, dy) { controls.autoRotate = false; flight = null; const p = now(); p.s.theta += dx; p.s.phi = Math.min(Math.PI - .35, Math.max(.35, p.s.phi + dy)); place(p); },
    dispose() { gl.setAnimationLoop(null); ro.disconnect(); io.disconnect(); o.canvas.removeEventListener('webglcontextlost', lost); controls.dispose(); scrap(root); scene.environment?.dispose(); gl.dispose(); },
  };
  stage.paint(o.finish); gl.render(scene, cam); o.onReady();
  return stage;
}
