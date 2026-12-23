// Čiastočky, vlny a strely
import * as THREE from 'three';
import { M } from './materials.js';
import { mesh, tube, rbox, lathe, curve, compact, extr } from './geo.js';
import { nail as nailModel, sph, group as G } from './models.js';
const V3 = THREE.Vector3, PN = 260, HN = 40, parts = []; let scene, pIdx = 0, pMesh, hMesh;
const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), ps3 = new V3(), pv = new V3(), pe = new THREE.Euler(), pc = new THREE.Color();
export const waves = [], shots = [];
export function initFx(sc) {
  scene = sc; pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ roughness: 0.6 }), PN);
  const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-0.5, -0.5, -1.3, 0, -1.1, 0.6); h.bezierCurveTo(-0.9, 1.1, -0.2, 1, 0, 0.45); h.bezierCurveTo(0.2, 1, 0.9, 1.1, 1.1, 0.6); h.bezierCurveTo(1.3, 0, 0.5, -0.5, 0, -1);
  hMesh = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(h, { depth: 0.2, bevelSize: 0.12, bevelThickness: 0.15, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 1 }), HN);
  for (const m of [pMesh, hMesh]) { m.frustumCulled = false; scene.add(m); } for (let i = 0; i < PN; i++) { parts.push({ life: 0, p: new V3(), v: new V3(), s: 0, max: 1, kind: '' }); pMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); pMesh.setColorAt(i, pc.set(0xffffff)); } for (let i = 0; i < HN; i++) { hMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); hMesh.setColorAt(i, pc.set(0xff6a7a)); }
}
export function spawnPart(p, v, c, s, life, kind = '') { const i = kind === 'heart' ? pIdx++ % HN : HN + pIdx++ % (PN - HN), q = parts[i]; q.life = q.max = life; q.p.copy(p); q.v.copy(v); q.s = s; q.kind = kind; (kind === 'heart' ? hMesh : pMesh).setColorAt(i, pc.set(c)); }
export function burst(p, c, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(); spawnPart(p, new V3(Math.cos(a) * sp * u, sp * (0.3 + Math.random() * 0.7), Math.sin(a) * sp * u), c, 0.07 + Math.random() * 0.13, 0.5 + Math.random() * 0.5); } }
export const dust = { c: 0xf3dcb8 };
export function puff(p, n = 5, c = dust.c) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; spawnPart(new V3(p.x, p.y + 0.08, p.z), new V3(Math.cos(a) * 1.8, 0.7, Math.sin(a) * 1.8), c, 0.13, 0.42, 'puff'); } }
export function partsTick(dt, yaw) {
  parts.forEach((q, i) => {
    const on = q.life > 0; if (on) { q.life -= dt; if (q.kind === 'puff') q.v.multiplyScalar(1 - 4 * dt); else if (q.kind !== 'heart' && q.kind !== 'wind') q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); }
    const k = on ? q.s * Math.min(1, q.life / q.max * 1.6) : 0, h = q.kind === 'heart';
    pMesh.setMatrixAt(i, pm.compose(q.p, pq.identity(), ps3.setScalar(h ? 0 : k))); if (i < HN) hMesh.setMatrixAt(i, pm.compose(q.p, pq.setFromEuler(pe.set(0, yaw + Math.sin(q.life * 5) * 0.5, 0)), ps3.setScalar(h ? k : 0)));
  }); for (const m of [pMesh, hMesh]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
// Stopy v snehu a prachu: plytké odtlačky, ktoré pomaly miznú
const FN = 110, foot = []; let fMesh, fI = 0;
export function addPrint(p, yaw, side, c, s = 1) { if (!fMesh) { const g = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2); fMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), FN); fMesh.frustumCulled = false; for (let i = 0; i < FN; i++) { foot.push({ k: 0 }); fMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); fMesh.setColorAt(i, pc.set(c)); } } if (!fMesh.parent) scene.add(fMesh); const i = fI++ % FN; Object.assign(foot[i], { k: 9, x: p.x + Math.cos(yaw) * side, y: p.y + 0.022, z: p.z - Math.sin(yaw) * side, yaw, s }); fMesh.setColorAt(i, pc.set(c)); fMesh.instanceColor.needsUpdate = true; }
export function printsTick(dt) { if (!fMesh?.parent) return; foot.forEach((f, i) => { if (f.k <= 0) return; f.k -= dt; const q = Math.max(0, Math.min(1, f.k / 2)); fMesh.setMatrixAt(i, pm.compose(ps3.set(f.x, f.y, f.z), pq.setFromEuler(pe.set(0, f.yaw, 0)), pv.set(0.13 * f.s * q, 1, 0.21 * f.s * q))); }); fMesh.instanceMatrix.needsUpdate = true; }
export const clearPrints = () => { if (!fMesh) return; foot.forEach((f, i) => { f.k = 0; fMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); }); fMesh.instanceMatrix.needsUpdate = true; fMesh.removeFromParent(); };
export function addWave(x, y, z, r = 1.5) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 10, 64), new THREE.MeshPhysicalMaterial({ color: 0xffb04a, emissive: 0xff7a1a, emissiveIntensity: 1.7, roughness: 0.5, transparent: true })); m.rotation.x = Math.PI / 2; m.position.set(x, y + 0.15, z); scene.add(m); waves.push({ m, r, x, y, z, hit: {} }); }
export function wavesTick(dt, chars, hit) {
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i], pr = w.r; w.r += 8.4 * dt; const v = Math.max(0.01, w.r); w.m.scale.set(v, v, 3); w.m.material.opacity = THREE.MathUtils.clamp((17 - w.r) / 5, 0, 1); w.m.visible = w.r > 1;
    if (w.r > 1) for (const c of Object.values(chars)) if (c.local && !w.hit[c.who]) { const d = Math.hypot(c.b.p.x - w.x, c.b.p.z - w.z); if (d < w.r + 0.35 && d > pr - 0.35 && c.b.p.y < w.y + 0.55 && c.b.p.y > w.y - 1) { w.hit[c.who] = 1; hit(c, w.x, w.z, 8); } }
    if (w.r > 17) dropWave(i); }
}
const dropWave = (i) => { const w = waves[i]; scene.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); waves.splice(i, 1); };
export const clearFx = () => { while (waves.length) dropWave(0); shots.splice(0).forEach((s) => scene.remove(s.m)); };
// Ukazovátko: označené miesto vidia obaja hráči
const pings = {}; const pingG = {};
export function addPing(w, p, c) { let g = pingG[w]; if (!g) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5), transparent: true, depthTest: false, depthWrite: false, fog: false }), m2 = new THREE.MeshBasicMaterial({ color: 0xfff6e6, transparent: true, depthTest: false, depthWrite: false, fog: false }); g = pingG[w] = new THREE.Group(); const mk2 = (geo, q, o) => { const x = new THREE.Mesh(geo, q); x.renderOrder = o; g.add(x); return x; }; const a = new THREE.ConeGeometry(0.36, 0.72, 20).rotateX(Math.PI).translate(0, 0.62, 0); mk2(a.clone().scale(1.28, 1.2, 1.28).translate(0, -0.05, 0), m2, 20); g.a = mk2(a, m, 21); g.a2 = mk2(new THREE.SphereGeometry(0.2, 16, 12).translate(0, 1.28, 0), m, 21); g.r = mk2(new THREE.TorusGeometry(0.6, 0.07, 8, 34).rotateX(Math.PI / 2), m, 20); scene.add(g); g.ms = [m, m2]; } g.position.copy(p); g.visible = true; pings[w] = 4.5; }
export function pingsTick(dt, cam) { for (const w in pings) { const g = pingG[w]; if (!(pings[w] > 0)) { g.visible = false; continue; } pings[w] -= dt; const k = pings[w], q = 4.5 - k, s = Math.max(0.55, cam.position.distanceTo(g.position) / 13) * Math.min(1, q * 6); g.scale.setScalar(s); g.children.forEach((o) => { if (o !== g.r) o.position.y = Math.abs(Math.sin(q * 4.2)) * 0.4 + 0.1; }); const u = (q * 0.9) % 1; g.r.scale.setScalar(0.5 + u * 1.5); g.ms.forEach((m) => { m.opacity = Math.min(1, k * 1.6); }); } }
export const clearPings = () => { for (const w in pings) { pings[w] = 0; pingG[w].visible = false; } };
// spoločný úder: svetlo od oboch hráčov do bossa
const beams = []; let beamG;
export function duoFx(from, to, c) { beamG ||= new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, 0.5, 0); const m = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), d = to.clone().sub(from); m.position.copy(from); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize()); m.scale.set(0.3, d.length(), 0.3); scene.add(m); beams.push({ m, k: 1, l: d.length() }); for (let i = 0; i < 14; i++) spawnPart(from.clone().addScaledVector(d, i / 14), new V3((Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3), c, 0.16, 0.8, i % 3 ? 'wind' : 'heart'); }
export function beamsTick(dt) { for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; b.k -= dt * 2.2; if (b.k <= 0) { scene.remove(b.m); b.m.material.dispose(); beams.splice(i, 1); } else { b.m.scale.set(0.34 * b.k, b.l, 0.34 * b.k); b.m.material.opacity = b.k; } } }
// strely podľa prostredia
const mk = (f) => { let o; return () => (o ||= compact(f(), [])).clone(); }, tail = (g, c, n = 3) => { for (let i = 1; i <= n; i++) g.add(sph(0.2 - i * 0.045, M.glow(c, 1.6), 0, 0.12 + i * 0.26, 0)); return g; };
const SHOT = {
  nail: () => nailModel(1.3), drop: mk(() => tail(new THREE.Group().add(sph(0.26, M.paint(0x5ab8ec, 1), 0, 0, 0, 1, 1.4, 1)), 0x5ab8ec)), fire: mk(() => tail(new THREE.Group().add(sph(0.28, M.glow(0xff8a2a, 3), 0, 0, 0, 1, 1.3, 1)), 0xffc23c)),
  bubble: mk(() => new THREE.Group().add(sph(0.34, M.paint(0xd8f6ff, 1), 0, 0, 0), sph(0.17, M.paint(0xffc4d4, 1), 0.2, 0.45, 0), sph(0.1, M.paint(0xd8f6ff, 1), -0.1, 0.75, 0))), steam: mk(() => new THREE.Group().add(sph(0.3, M.matte(0xffffff), 0, 0, 0), sph(0.24, M.matte(0xf0f4ff), 0.12, 0.35, 0), sph(0.16, M.matte(0xffffff), -0.08, 0.65, 0))),
  ink: mk(() => new THREE.Group().add(sph(0.27, M.paint(0x2f3f9a, 1), 0, 0, 0, 1, 1.4, 1), sph(0.14, M.paint(0x2f3f9a, 1), 0.08, 0.55, 0))), star: mk(() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.6283, r = i % 2 ? 0.17 : 0.42; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); return tail(new THREE.Group().add(mesh(extr(s, 0.1, 0.05, 2), M.glow(0xffd860, 2.4))), 0xffe9a0); }),
  snow: mk(() => new THREE.Group().add(sph(0.27, M.matte(0xf6faff), 0, 0, 0), sph(0.13, M.matte(0xffffff), 0.1, 0.4, 0.05), sph(0.09, M.matte(0xffffff), -0.1, 0.62, 0))), coal: mk(() => tail(new THREE.Group().add(sph(0.25, M.matte(0x2f2a30), 0, 0, 0, 1, 1, 1, 7), sph(0.15, M.glow(0xff7a2a, 3), 0.1, -0.1, 0.1)), 0xff8a3a)), moth: mk(() => { const g = new THREE.Group().add(sph(0.12, M.yarn(0xf1dfc4), 0, 0, 0, 1, 2, 1)); for (const q of [-1, 1]) { const w = sph(0.24, M.glow(0xffd27a, 1.3), q * 0.2, 0.04, 0, 1, 1.3, 0.15); w.rotation.z = q * 0.5; g.add(w); } return tail(g, 0xffd890, 2); }),
  car: mk(() => { const g = new THREE.Group(), c = new THREE.Group(); c.add(mesh(rbox(0.5, 0.24, 0.95, 0.1), M.paint(0xe2453c, 1)), mesh(rbox(0.4, 0.22, 0.45, 0.1), M.paint(0xbfe6f4, 1), 0, 0.2, -0.05)); for (const x of [-1, 1]) for (const z of [-1, 1]) c.add(sph(0.13, M.paint(0x2a2226, 1), x * 0.24, -0.1, z * 0.28, 0.5, 1, 1, 12)); c.rotation.x = Math.PI / 2; g.add(c); return g; }),
};
export function addShot(kind, from, t, own, id, who, spd = 48) { const m = SHOT[kind](); scene.add(m); m.position.copy(from); shots.push({ m, t, from, k: 0, T: Math.max(0.1, from.distanceTo(t.pos) / spd), own, id, who }); }
export function shotsTick(dt, land) { for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.k = Math.min(1, s.k + dt / s.T); s.m.position.lerpVectors(s.from, s.t.pos, s.k); s.m.lookAt(s.t.pos); s.m.rotateX(-Math.PI / 2); if (s.k === 1) { scene.remove(s.m); shots.splice(i, 1); burst(s.t.pos, 0xffd890, 8, 3); land(s); } } }
export const warmFx = () => { const g = new THREE.Group(); Object.values(SHOT).forEach((f) => g.add(f())); return g; };
// dáždnik na plachtenie
export function umbrella(c) { const g = G(), n = 8; for (let i = 0; i < n; i++) g.add(mesh(new THREE.SphereGeometry(1.05, 5, 8, i * Math.PI * 2 / n, Math.PI * 2 / n, 0, 1.15), Object.assign(M.fabric(i % 2 ? 0xfff1dc : c), { side: THREE.DoubleSide }), 0, 1.1, 0)); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8), M.varnish(0x9a5f34), 0, 1.1, 0), sph(0.06, M.metal(0xf0c050, 0.3), 0, 2.18, 0)); return compact(g, []); }
