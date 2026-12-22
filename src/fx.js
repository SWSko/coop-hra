// Čiastočky, vlny a strely
import * as THREE from 'three';
import { M } from './materials.js';
import { mesh, tube, rbox, lathe, curve, compact, extr } from './geo.js';
import { nail as nailModel, sph, group as G } from './models.js';
const V3 = THREE.Vector3, PN = 260, HN = 40, parts = []; let scene, pIdx = 0, pMesh, hMesh;
const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), ps3 = new V3(), pe = new THREE.Euler(), pc = new THREE.Color();
export const waves = [], shots = [];
export function initFx(sc) {
  scene = sc; pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ roughness: 0.6 }), PN);
  const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-0.5, -0.5, -1.3, 0, -1.1, 0.6); h.bezierCurveTo(-0.9, 1.1, -0.2, 1, 0, 0.45); h.bezierCurveTo(0.2, 1, 0.9, 1.1, 1.1, 0.6); h.bezierCurveTo(1.3, 0, 0.5, -0.5, 0, -1);
  hMesh = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(h, { depth: 0.2, bevelSize: 0.12, bevelThickness: 0.15, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 1 }), HN);
  for (const m of [pMesh, hMesh]) { m.frustumCulled = false; scene.add(m); } for (let i = 0; i < PN; i++) { parts.push({ life: 0, p: new V3(), v: new V3(), s: 0, max: 1, kind: '' }); pMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); pMesh.setColorAt(i, pc.set(0xffffff)); } for (let i = 0; i < HN; i++) { hMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); hMesh.setColorAt(i, pc.set(0xff6a7a)); }
}
export function spawnPart(p, v, c, s, life, kind = '') { const i = kind === 'heart' ? pIdx++ % HN : HN + pIdx++ % (PN - HN), q = parts[i]; q.life = q.max = life; q.p.copy(p); q.v.copy(v); q.s = s; q.kind = kind; (kind === 'heart' ? hMesh : pMesh).setColorAt(i, pc.set(c)); }
export function burst(p, c, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(); spawnPart(p, new V3(Math.cos(a) * sp * u, sp * (0.3 + Math.random() * 0.7), Math.sin(a) * sp * u), c, 0.07 + Math.random() * 0.13, 0.5 + Math.random() * 0.5); } }
export function puff(p, n = 5, c = 0xf3dcb8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; spawnPart(new V3(p.x, p.y + 0.08, p.z), new V3(Math.cos(a) * 1.8, 0.7, Math.sin(a) * 1.8), c, 0.13, 0.42, 'puff'); } }
export function partsTick(dt, yaw) {
  parts.forEach((q, i) => {
    const on = q.life > 0; if (on) { q.life -= dt; if (q.kind === 'puff') q.v.multiplyScalar(1 - 4 * dt); else if (q.kind !== 'heart' && q.kind !== 'wind') q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); }
    const k = on ? q.s * Math.min(1, q.life / q.max * 1.6) : 0, h = q.kind === 'heart';
    pMesh.setMatrixAt(i, pm.compose(q.p, pq.identity(), ps3.setScalar(h ? 0 : k))); if (i < HN) hMesh.setMatrixAt(i, pm.compose(q.p, pq.setFromEuler(pe.set(0, yaw + Math.sin(q.life * 5) * 0.5, 0)), ps3.setScalar(h ? k : 0)));
  }); for (const m of [pMesh, hMesh]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
export function addWave(x, y, z, r = 1.5) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 10, 64), new THREE.MeshPhysicalMaterial({ color: 0xffb04a, emissive: 0xff7a1a, emissiveIntensity: 1.7, roughness: 0.5, transparent: true })); m.rotation.x = Math.PI / 2; m.position.set(x, y + 0.15, z); scene.add(m); waves.push({ m, r, x, y, z, hit: {} }); }
export function wavesTick(dt, chars, hit) {
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i], pr = w.r; w.r += 8.4 * dt; const v = Math.max(0.01, w.r); w.m.scale.set(v, v, 3); w.m.material.opacity = THREE.MathUtils.clamp((17 - w.r) / 5, 0, 1); w.m.visible = w.r > 1;
    if (w.r > 1) for (const c of Object.values(chars)) if (c.local && !w.hit[c.who]) { const d = Math.hypot(c.b.p.x - w.x, c.b.p.z - w.z); if (d < w.r + 0.35 && d > pr - 0.35 && c.b.p.y < w.y + 0.55 && c.b.p.y > w.y - 1) { w.hit[c.who] = 1; hit(c, w.x, w.z, 8); } }
    if (w.r > 17) dropWave(i); }
}
const dropWave = (i) => { const w = waves[i]; scene.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); waves.splice(i, 1); };
export const clearFx = () => { while (waves.length) dropWave(0); shots.splice(0).forEach((s) => scene.remove(s.m)); };
// strely podľa prostredia
const mk = (f) => { let o; return () => (o ||= compact(f(), [])).clone(); }, tail = (g, c, n = 3) => { for (let i = 1; i <= n; i++) g.add(sph(0.2 - i * 0.045, M.glow(c, 1.6), 0, 0.12 + i * 0.26, 0)); return g; };
const SHOT = {
  nail: () => nailModel(1.3), drop: mk(() => tail(new THREE.Group().add(sph(0.26, M.paint(0x5ab8ec, 1), 0, 0, 0, 1, 1.4, 1)), 0x5ab8ec)), fire: mk(() => tail(new THREE.Group().add(sph(0.28, M.glow(0xff8a2a, 3), 0, 0, 0, 1, 1.3, 1)), 0xffc23c)),
  bubble: mk(() => new THREE.Group().add(sph(0.34, M.paint(0xd8f6ff, 1), 0, 0, 0), sph(0.17, M.paint(0xffc4d4, 1), 0.2, 0.45, 0), sph(0.1, M.paint(0xd8f6ff, 1), -0.1, 0.75, 0))), steam: mk(() => new THREE.Group().add(sph(0.3, M.matte(0xffffff), 0, 0, 0), sph(0.24, M.matte(0xf0f4ff), 0.12, 0.35, 0), sph(0.16, M.matte(0xffffff), -0.08, 0.65, 0))),
  ink: mk(() => new THREE.Group().add(sph(0.27, M.paint(0x2f3f9a, 1), 0, 0, 0, 1, 1.4, 1), sph(0.14, M.paint(0x2f3f9a, 1), 0.08, 0.55, 0))), star: mk(() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.6283, r = i % 2 ? 0.17 : 0.42; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); return tail(new THREE.Group().add(mesh(extr(s, 0.1, 0.05, 2), M.glow(0xffd860, 2.4))), 0xffe9a0); }),
  car: mk(() => { const g = new THREE.Group(), c = new THREE.Group(); c.add(mesh(rbox(0.5, 0.24, 0.95, 0.1), M.paint(0xe2453c, 1)), mesh(rbox(0.4, 0.22, 0.45, 0.1), M.paint(0xbfe6f4, 1), 0, 0.2, -0.05)); for (const x of [-1, 1]) for (const z of [-1, 1]) c.add(sph(0.13, M.paint(0x2a2226, 1), x * 0.24, -0.1, z * 0.28, 0.5, 1, 1, 12)); c.rotation.x = Math.PI / 2; g.add(c); return g; }),
};
export function addShot(kind, from, t, own, id, who, spd = 48) { const m = SHOT[kind](); scene.add(m); m.position.copy(from); shots.push({ m, t, from, k: 0, T: Math.max(0.1, from.distanceTo(t.pos) / spd), own, id, who }); }
export function shotsTick(dt, land) { for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.k = Math.min(1, s.k + dt / s.T); s.m.position.lerpVectors(s.from, s.t.pos, s.k); s.m.lookAt(s.t.pos); s.m.rotateX(-Math.PI / 2); if (s.k === 1) { scene.remove(s.m); shots.splice(i, 1); burst(s.t.pos, 0xffd890, 8, 3); land(s); } } }
export const warmFx = () => { const g = new THREE.Group(); Object.values(SHOT).forEach((f) => g.add(f())); return g; };
// dáždnik na plachtenie
export function umbrella(c) { const g = G(), n = 8; for (let i = 0; i < n; i++) g.add(mesh(new THREE.SphereGeometry(1.05, 5, 8, i * Math.PI * 2 / n, Math.PI * 2 / n, 0, 1.15), Object.assign(M.fabric(i % 2 ? 0xfff1dc : c), { side: THREE.DoubleSide }), 0, 1.1, 0)); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8), M.varnish(0x9a5f34), 0, 1.1, 0), sph(0.06, M.metal(0xf0c050, 0.3), 0, 2.18, 0)); return compact(g, []); }
