'use client';
// The vitrine: one object at a time, turning in a field of steel rods that lean away from the pointer. Loaded only when it's nearly on screen.
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Box3, BufferAttribute, BufferGeometry, Color, CylinderGeometry, type Group, InstancedBufferAttribute, type InstancedMesh, MathUtils, MeshStandardMaterial, NeutralToneMapping, Object3D, type Points, ShaderMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Finish } from '@noire/shared';
import { asset } from '@/lib/media';
import { finish as finishes, paint, room } from '@/lib/metal';

interface Props { id: string; finish: Finish; still: boolean; onReady: () => void; onLost: () => void }
const phone = () => matchMedia('(max-width: 48rem)').matches;

/** Hundreds of rods in a single draw call. The wave runs on the graphics card. */
function Rods({ still }: { still: boolean }) {
  const ref = useRef<InstancedMesh>(null), n = phone() ? 260 : 720, time = useMemo(() => ({ t: { value: 0 }, at: { value: new Vector3(0, 0, 9) } }), []);
  const geometry = useMemo(() => new CylinderGeometry(.014, .014, 1, 8).translate(0, .5, 0), []);
  const material = useMemo(() => {
    const m = new MeshStandardMaterial({ color: '#c9ccd1', metalness: 1, roughness: .18 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time.t; s.uniforms.uAt = time.at;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uAt; attribute float aSeed;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 foot = instanceMatrix[3].xyz; vec2 away = foot.xz - uAt.xz; float push = exp(-dot(away, away) * .9);
        float k = position.y * position.y; vec2 bend = vec2(sin(uTime * .7 + foot.x * 1.3 + aSeed * 3.), cos(uTime * .55 + foot.z * 1.7 + aSeed * 5.)) * .05 + normalize(away + 1e-4) * push * .5;
        transformed.xz += bend * k / vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));`);
    };
    return m;
  }, [time]);
  useLayoutEffect(() => {
    const o = new Object3D(), seeds = new Float32Array(n), red = new Color('#d4001f'), pale = new Color('#ffffff'); let i = 0, k = 0;
    // A golden-angle spiral with a clearing in the middle for the object.
    while (i < n) { k++; const a = k * 2.39996, r = 1.35 + .145 * Math.sqrt(k), h = MathUtils.lerp(.5, 2.7, MathUtils.smoothstep(r, 1.3, 5)) * (.6 + ((k * 7919) % 97) / 97 * .8); const x = Math.cos(a) * r * 1.35, z = Math.sin(a) * r; if (z > .9) continue; o.position.set(x, -3.8, z); o.scale.set(1, 2.7 + h, 1); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, k % 41 === 0 ? red : pale); seeds[i] = (k * 131 % 89) / 89; i++; }
    geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 1)); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere();
  }, [n, geometry]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame(({ clock, pointer, viewport }) => { if (still) return; time.t.value = clock.elapsedTime; time.at.value.lerp(new Vector3(pointer.x * viewport.width * .5, 0, -pointer.y * 2.4), .06); });
  return <instancedMesh ref={ref} args={[geometry, material, n]} />;
}

/** Dust in the light. */
function Dust({ still }: { still: boolean }) {
  const ref = useRef<Points>(null), n = phone() ? 140 : 420;
  const [geometry, material] = useMemo(() => {
    const at = new Float32Array(n * 3); for (let i = 0; i < n; i++) { at[i * 3] = ((i * 137.5) % 100) / 100 * 9 - 4.5; at[i * 3 + 1] = ((i * 71.3) % 100) / 100 * 3.6 - 1.3; at[i * 3 + 2] = ((i * 29.7) % 100) / 100 * 5 - 3; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(at, 3));
    return [g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uSize: { value: 1 } },
      vertexShader: 'uniform float uTime, uSize; varying float vA; void main() { vec3 p = position; p.y = mod(p.y + 1.3 + uTime * .05 * (.4 + fract(p.x * 7.3)), 3.6) - 1.3; p.x += sin(uTime * .3 + p.z * 4.) * .08; vec4 v = modelViewMatrix * vec4(p, 1.); vA = smoothstep(0., .5, p.y + 1.3) * smoothstep(2.3, 1.5, p.y); gl_PointSize = uSize * (6. + 9. * fract(p.z * 13.7)) / -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., 1., 1., smoothstep(.5, .1, d) * vA * .8); }' })] as const;
  }, [n]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame(({ clock, gl }) => { if (!still) material.uniforms.uTime!.value = clock.elapsedTime; material.uniforms.uSize!.value = gl.getPixelRatio(); });
  return <points ref={ref} geometry={geometry} material={material} />;
}

function Piece({ id, finish, still, onReady }: Omit<Props, 'onLost'>) {
  const gltf = useLoader(GLTFLoader, asset(`/3d/${id}.glb`), (l) => { l.setMeshoptDecoder(MeshoptDecoder); }), spin = useRef<Group>(null), born = useRef(0), drag = useRef({ on: false, x: 0, v: 0 }), el = useThree((s) => s.gl.domElement), invalidate = useThree((s) => s.invalidate);
  const model = useMemo(() => {
    const root = gltf.scene.clone(), holder = new Object3D(); const box = new Box3().setFromObject(root), size = box.getSize(new Vector3()), k = 2.05 / Math.max(size.y, Math.hypot(size.x, size.z) * .78);
    root.position.copy(box.getCenter(new Vector3())).multiplyScalar(-k); root.scale.setScalar(k); holder.add(root); paint(finishes(root), finish); return holder;
  }, [gltf, finish]);
  useEffect(() => { onReady(); invalidate(); born.current = 0; }, [model, onReady, invalidate]);
  useEffect(() => {
    const d = drag.current, down = (e: PointerEvent) => { d.on = true; d.x = e.clientX; }, move = (e: PointerEvent) => { if (d.on) { d.v = (e.clientX - d.x) * .011; d.x = e.clientX; if (spin.current) spin.current.rotation.y += d.v; invalidate(); } }, up = () => { d.on = false; };
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  }, [el, invalidate]);
  useFrame(({ clock, pointer }, dt) => {
    const g = spin.current; if (!g) return; const d = drag.current; born.current = still ? 1 : Math.min(1, born.current + dt * 1.15); const e = 1 - (1 - born.current) ** 4;
    g.scale.setScalar(.72 + .28 * e); g.position.y = .02 - (1 - e) * .7 + (still ? 0 : Math.sin(clock.elapsedTime * .8) * .035);
    if (!still && !d.on) { d.v = MathUtils.lerp(d.v, dt * .28, .05); g.rotation.y += d.v + (1 - e) * dt * 5; }
    g.rotation.x = MathUtils.lerp(g.rotation.x, (id === 'spine-collar' ? .5 : id === 'visor' ? .1 : .12) - (still ? 0 : pointer.y * .1), .08);
  });
  // The outer group places it: clear of the words, which sit below it on a phone and to its left elsewhere.
  return <group position={phone() ? [0, .46, 0] : [.75, 0, 0]} scale={phone() ? .56 : 1}><group ref={spin} rotation={[.12, -.5, 0]}><primitive object={model} /></group></group>;
}

function Light({ onLost }: { onLost: () => void }) {
  const { gl, scene } = useThree();
  useEffect(() => { const t = room(gl), lost = (e: Event) => { e.preventDefault(); onLost(); }; scene.environment = t; gl.domElement.addEventListener('webglcontextlost', lost); return () => { scene.environment = null; t.dispose(); gl.domElement.removeEventListener('webglcontextlost', lost); }; }, [gl, scene, onLost]);
  return <><directionalLight position={[-5, 7, 5]} intensity={1.4} /><fog attach="fog" args={['#c9ccd0', 6.5, 12.5]} /></>;
}
/** Fewer pixels when frames run long. */
function Pace() { const slow = useRef(0), set = useThree((s) => s.setDpr), now = useThree((s) => s.viewport.dpr); useFrame((_, dt) => { if (dt > .04 && dt < .5) { if (++slow.current > 24 && now > 1) { set(Math.max(1, now - .5)); slow.current = 0; } } else if (slow.current) slow.current -= .25; }); return null; }

export default function VitrineScene({ still, onLost, ...rest }: Props) {
  const host = useRef<HTMLDivElement>(null), wake = useRef<((on: boolean) => void) | null>(null);
  useEffect(() => { const io = new IntersectionObserver(([e]) => wake.current?.(!!e?.isIntersecting)); io.observe(host.current!); return () => io.disconnect(); }, []);
  return <div ref={host} style={{ position: 'absolute', inset: 0 }}><Canvas frameloop={still ? 'demand' : 'always'} dpr={[1, phone() ? 1.5 : 1.75]} camera={{ fov: 30, position: [0, .55, 7.2], near: .1, far: 40 }} gl={{ alpha: true, antialias: true, powerPreference: 'low-power', toneMapping: NeutralToneMapping }} aria-label="A 3D object among steel rods. Drag to turn it." role="img"
    onCreated={({ setFrameloop }) => { wake.current = (on) => { if (!still) setFrameloop(on ? 'always' : 'never'); }; }}><Light onLost={onLost} /><Pace /><Rods still={still} /><Dust still={still} /><Suspense fallback={null}><Piece still={still} {...rest} /></Suspense></Canvas></div>;
}
