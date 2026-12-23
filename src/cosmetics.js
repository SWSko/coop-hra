// Ozdoby z obchodu: čiapky, farba oblečenia, farba nite, stopa pri behu.
import * as THREE from 'three';
import { M } from './materials.js';
import { rbox, extr, lathe, curve, mesh, compact, Q } from './geo.js';
import { sph, group as G, hq, dressMat, clothMat } from './models.js';
import { flower } from './props.js';
import { save } from './save.js';
const L = (pts, m) => mesh(lathe(curve(pts, 20), 34), m);
const HATS = {
  'hat-crown': () => { const g = G(), m = M.metal(0xf0c050, 0.22); g.add(mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.14, 26), m, 0, 0.07, 0)); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(mesh(new THREE.ConeGeometry(0.07, 0.2, 10), m, Math.cos(a) * 0.19, 0.22, Math.sin(a) * 0.19), sph(0.034, M.paint(i % 2 ? 0xd8404a : 0x46b3a5, 1), Math.cos(a) * 0.19, 0.33, Math.sin(a) * 0.19)); } return g; },
  'hat-party': () => { const g = G(); [0xef8ea6, 0xfff1dc, 0x4fa3c9, 0xfff1dc, 0xf4c63c].forEach((c, i) => g.add(mesh(new THREE.CylinderGeometry(0.2 * (1 - (i + 1) / 5.2), 0.2 * (1 - i / 5.2), 0.1, 24), M.fabric(c), 0, 0.05 + i * 0.1, 0))); g.add(sph(0.075, M.yarn(0xf4c63c), 0, 0.53, 0)); return g; },
  'hat-flower': () => { const g = G(), f = flower(() => 0.3, 0.42).o; const h = f.children[1]; h.position.set(0, 0.06, 0); h.rotation.set(0.35, 0, 0.1); g.add(h); return g; },
  'hat-wizard': () => { const g = G(), m = M.fabric(0x4a4a9a); g.add(L([[0, 0.02], [0.42, 0], [0.43, 0.03], [0.24, 0.07], [0.17, 0.3], [0.08, 0.55], [0, 0.72]], m), mesh(new THREE.TorusGeometry(0.225, 0.03, 8, 26).rotateX(Math.PI / 2), M.metal(0xf0c050, 0.3), 0, 0.09, 0)); for (let i = 0; i < 6; i++) { const y = 0.18 + i * 0.07, r = 0.2 - i * 0.022; g.add(sph(0.025, M.glow(0xffe08a, 1.6), Math.cos(i * 2.2) * r, y, Math.sin(i * 2.2) * r)); } return g; },
  'hat-chef': () => { const g = G(), m = M.fabric(0xfffaf0); g.add(mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.2, 26), m, 0, 0.1, 0), sph(0.24, m, 0, 0.34, 0, 1.1, 0.7, 1.1)); for (let i = 0; i < 6; i++) g.add(sph(0.14, m, Math.cos(i * 1.047) * 0.19, 0.3, Math.sin(i * 1.047) * 0.19)); return g; },
  'hat-bow': () => { const g = G(), m = M.fabric(0xe0405a); for (const s of [-1, 1]) { const w = sph(0.17, m, s * 0.17, 0.1, 0.05, 1.15, 0.8, 0.5); w.rotation.z = s * 0.25; g.add(w); } g.add(sph(0.075, M.fabric(0xb82e46), 0, 0.09, 0.09)); return g; },
  'hat-star': () => { const g = G(), s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.6283, r = i % 2 ? 0.15 : 0.34; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); g.add(mesh(extr(s, 0.07, 0.05, 3), M.metal(0xffc845, 0.2), 0, 0.36, -0.03), mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 28).rotateX(Math.PI / 2), M.metal(0xffc845, 0.25), 0, 0.03, 0)); for (let i = 0; i < 5; i++) g.add(sph(0.035, M.glow(0xfff0a0, 2.4), Math.sin(i * 1.2566) * 0.34, 0.36 + Math.cos(i * 1.2566) * 0.34, 0)); return g; },
  'hat-helm': () => { const g = G(), m = M.metal(0xdfe5ee, 0.2), r = M.fabric(0xd8303c); g.add(L([[0.27, -0.02], [0.29, 0.03], [0.26, 0.16], [0.17, 0.29], [0, 0.33]], m), mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 30).rotateX(Math.PI / 2), M.metal(0xf0c050, 0.25), 0, 0.02, 0)); for (let i = 0; i < 8; i++) { const a = -0.9 + i * 0.3; g.add(sph(0.075, r, 0, 0.31 + Math.cos(a) * 0.17, -0.02 - Math.sin(a) * 0.3, 0.6, 1.25, 1)); } return g; },
};
const made = new Map();
export function dress(c) {
  const o = save.d.on[c.who] || {}, m = c.model, key = JSON.stringify(o); if (c.look === key) return; c.look = key; m.hat0 ||= [...m.hat.children];
  m.hat.clear(); if (HATS[o.hat]) { const k = c.who + o.hat; if (!made.has(k)) made.set(k, compact(hq(HATS[o.hat]), [])); const h = made.get(k); h.position.set(0, c.who === 'd' ? 0.12 : -0.02, 0); m.hat.add(h); } else m.hat.add(...m.hat0.length ? m.hat0 : [G()]);
  const col = save.item(o.col)?.c, mat = col ? (c.who === 'g' ? dressMat(col) : clothMat(col)) : m.cloth; m.root.traverse((q) => { if (q.isMesh && (q.userData.cloth || q.material === m.cloth)) { q.userData.cloth = 1; q.material = mat; } });
  c.lineC = save.item(o.thr)?.c || 0; c.trail = save.item(o.tr) || null;
}
