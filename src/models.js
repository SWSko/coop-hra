import * as THREE from 'three';
import { M, MQ } from './materials.js';
import { canvasTex } from './textures.js';
import { rbox, lathe, curve, tube, mesh, extr, scaleUV, worldUV, compact, seg as sg, Q as LOD } from './geo.js';

const G = () => new THREE.Group();
const fine = (o) => { scaleUV(o.geometry, 3, 2); return o; };
const sph = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, seg = 28) => { const o = mesh(new THREE.SphereGeometry(r, sg(seg, 10), sg(seg * 0.7, 8)), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const cap = (r, l, m, x, y, z) => mesh(new THREE.CapsuleGeometry(r, l, 5, 14), m, x, y, z);

// ---------- Rekvizity ----------
export function button(r, c, holes = 4) {
  const g = G(), h = r * 0.3;
  g.add(mesh(lathe(curve([[0, h * 0.45], [r * 0.6, h * 0.45], [r * 0.72, h * 0.75], [r * 0.86, h], [r, h * 0.6], [r * 0.95, 0.02], [0, 0]], 36), 44), M.paint(c, 1)));
  for (let i = 0; i < holes; i++) {
    const a = (i + 0.5) / holes * Math.PI * 2, x = Math.cos(a) * r * 0.27, z = Math.sin(a) * r * 0.27;
    g.add(mesh(new THREE.CylinderGeometry(r * 0.11, r * 0.11, h * 0.06, 16), M.matte(0x2a1a18), x, h * 0.47, z, false));
  }
  return g;
}
export function screw(h = 2, r = 0.3, m = M.metal(0xe2b866, 0.35)) {
  const g = G(), p = [[0, 0], [r * 0.25, h * 0.12]];
  for (let i = 0; i < 12; i++) { const y = h * (0.14 + i * 0.055), q = Math.min(1, 0.4 + i * 0.12); p.push([r * 0.42 * q, y], [r * 0.66 * q, y + h * 0.022], [r * 0.42 * q, y + h * 0.045]); }
  p.push([r * 0.5, h * 0.83], [r * 1.1, h * 0.95], [r * 1.05, h], [0, h]);
  g.add(mesh(lathe(p, 24), m)); g.add(mesh(rbox(r * 1.7, 0.04, r * 0.3, 0.01), M.matte(0x33291f), 0, h, 0, false));
  return g;
}
export function nail(h = 2.4) {
  const g = G(), m = M.metal(0xd6dbe2, 0.3);
  g.add(mesh(lathe([[0, -h * 0.5], [0.11, -h * 0.36], [0.11, h * 0.46], [0.36, h * 0.46], [0.38, h * 0.49], [0.34, h * 0.53], [0, h * 0.54]], 22), m));
  return g;
}
export function spool(r, h, c, wood = 0xe0b078) {
  const g = G(), w = M.varnish(wood);
  const fl = curve([[0, 0], [r * 0.95, 0], [r, h * 0.05], [r * 0.93, h * 0.12], [r * 0.6, h * 0.14], [0, h * 0.14]], 30);
  g.add(mesh(lathe(fl, 40), w)); const t = mesh(lathe(fl, 40), w, 0, h, 0); t.rotation.x = Math.PI; g.add(t);
  g.add(mesh(lathe(curve([[r * 0.62, h * 0.12], [r * 0.78, h * 0.25], [r * 0.82, h * 0.5], [r * 0.78, h * 0.75], [r * 0.62, h * 0.88]], 20), 40, [4 * r, h * 0.55]), M.yarn(c)));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, 0.02, 20), M.matte(0x3a2618), 0, h + 0.005, 0, false));
  return g;
}
export function pencil(l, r, c) {
  const g = G(), hex = (geo) => { const q = geo.toNonIndexed(); q.computeVertexNormals(); return q; };
  g.add(mesh(hex(new THREE.CylinderGeometry(r, r, l * 0.78, 6)), M.paint(c), 0, l * 0.46, 0));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.32, r * 0.98, l * 0.11, 24), M.wood(0xf0c890), 0, l * 0.905, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.02, r * 0.32, l * 0.04, 16), M.matte(0x2b2b33), 0, l * 0.98, 0));
  g.add(mesh(lathe([[r * 1.02, 0], [r * 1.1, l * 0.01], [r * 1.02, l * 0.02], [r * 1.1, l * 0.03], [r * 1.02, l * 0.045]], 20), M.metal(0xe8c15f), 0, l * 0.03, 0));
  g.add(mesh(lathe(curve([[0, -r], [r * 0.7, -r * 0.8], [r, 0], [r, l * 0.035]], 14), 20), M.matte(0xe88a92), 0, 0, 0));
  return g;
}
const bookTitles = ['O dvoch hračkách', 'Šitie od A po Z', 'Majster dielne', 'Rozprávky', 'Stolár Jano', 'Veľký vzorník'];
const labels = [];
export function book(w, h, d, c, i = 0) {
  const g = G(), t = Math.min(0.16, h * 0.14), cover = M.fabric(c, 0xffe0b0);
  g.add(mesh(rbox(w, t, d, 0.07, 0.95), cover, 0, t / 2, 0)); g.add(mesh(rbox(w, t, d, 0.07, 0.95), cover, 0, h - t / 2, 0));
  g.add(mesh(rbox(w - 0.36, h - t * 1.6, d - 0.3, 0.04, 0.35, 'x'), M.pages(), 0, h / 2, -0.06));
  const sp = mesh(new THREE.CylinderGeometry(h / 2, h / 2, w, 28, 1, false, 0, Math.PI), cover, 0, h / 2, d / 2 - 0.05); sp.scale.set(1, 1, 0.45);
  sp.rotation.z = Math.PI / 2; const holder = G(); sp.scale.set(1, 1, 1); holder.add(sp); g.add(holder); sp.rotation.set(-Math.PI / 2, 0, Math.PI / 2, 'XYZ');
  sp.geometry.dispose(); sp.geometry = worldUV(extr(spineShape(h), w, 0.001, 1), 0.5); sp.rotation.set(0, Math.PI / 2, 0); sp.position.set(-w / 2, 0, d / 2 - 0.12);
  const tx = labels[i % 6] ? null : canvasTex(512, 64, (k, W, H) => { k.clearRect(0, 0, W, H); k.fillStyle = '#ffe7b0'; k.font = '700 38px "Baloo 2"'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(bookTitles[i % 6], W / 2, H / 2 + 3); k.fillRect(20, 10, 60, 3); k.fillRect(20, H - 13, 60, 3); k.fillRect(W - 80, 10, 60, 3); k.fillRect(W - 80, H - 13, 60, 3); });
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.8, h * 6), Math.min(w * 0.1, h * 0.75)), (labels[i % 6] ||= new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.5, metalness: 0.3 })));
  lb.position.set(0, h / 2, d / 2 + 0.105); g.add(lb); lb.receiveShadow = true;
  return g;
}
function spineShape(h) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-0.42, h / 2, 0, h); s.lineTo(0.1, h); s.lineTo(0.1, 0); s.closePath(); return s; }
export function jar(r, h, c, full = 0.7) {
  const g = G();
  g.add(mesh(lathe(curve([[0, 0.05], [r * 0.85, 0.05], [r * 0.93, 0.2], [r * 0.93, h * full], [0, h * full]], 40), 36), M.paint(c)));
  const gl = mesh(lathe(curve([[0, 0], [r * 0.9, 0], [r, 0.18], [r, h * 0.8], [r * 0.82, h * 0.92], [r * 0.82, h]], 34), 40), M.glass(0xffffff, 0.22), 0, 0, 0, false); g.add(gl);
  g.add(mesh(lathe([[0, h * 1.12], [r * 0.82, h * 1.12], [r * 0.9, h * 1.08], [r * 0.9, h * 0.96], [r * 0.84, h * 0.95]], 40), M.metal(0xe0b660, 0.35)));
  return g;
}
export function tin(r, h, c) {
  const g = G();
  g.add(mesh(lathe([[0, 0], [r * 0.97, 0], [r, 0.08], [r * 0.96, 0.14], [r * 0.96, h - 0.14], [r, h - 0.08], [r * 0.97, h], [r * 0.85, h], [r * 0.83, h - 0.12], [0, h - 0.12]], 44), M.metal(0xcfd4da, 0.32)));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.975, r * 0.975, h * 0.66, 44, 1, true), M.paint(c), 0, h * 0.5, 0));
  g.add(mesh(new THREE.TorusGeometry(r * 0.98, 0.045, sg(8, 5), sg(44, 12), Math.PI), M.metal(0xb9bec6, 0.35), 0, h * 0.8, 0));
  return g;
}
export function gear(r, teeth, d, m) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = i % 4, q = k === 1 || k === 2 ? r : r * 0.84; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.2, 0, Math.PI * 2, true); s.holes.push(hole);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.17, 0, Math.PI * 2, true); s.holes.push(h); }
  return mesh(extr(s, d, 0.06, 2), m);
}
export function mug(r, h, c) {
  const g = G();
  g.add(mesh(lathe(curve([[0, 0], [r * 0.8, 0], [r * 0.97, 0.15], [r, h * 0.5], [r * 1.02, h], [r * 0.92, h], [r * 0.9, h * 0.5], [r * 0.86, 0.25], [0, 0.22]], 48), 44), M.paint(c, 1)));
  const t = mesh(new THREE.TorusGeometry(h * 0.29, r * 0.12, sg(14, 5), sg(30, 12), Math.PI), M.paint(c, 1), r * 0.96, h * 0.5, 0); t.rotation.z = -Math.PI / 2; g.add(t);
  return g;
}
export function brush(l, c, tip) {
  const g = G();
  g.add(mesh(lathe(curve([[0, 0], [0.1, 0.02], [0.13, l * 0.2], [0.2, l * 0.55], [0.14, l * 0.7]], 26), 18), M.paint(c)));
  g.add(mesh(lathe([[0.15, l * 0.69], [0.19, l * 0.71], [0.21, l * 0.82], [0.2, l * 0.83]], 18), M.metal(0xd9dde2)));
  g.add(mesh(lathe(curve([[0.19, l * 0.82], [0.26, l * 0.88], [0.17, l * 0.96], [0, l * 1.02]], 16), 18, [6, 1]), M.yarn(tip)));
  return g;
}
export function plant(pot = 0xc96f4a) {
  const g = G();
  g.add(mesh(lathe(curve([[0, 0], [1, 0], [1.25, 1.6], [1.45, 1.65], [1.45, 2.1], [1.28, 2.12], [1.2, 1.8], [0, 1.8]], 44), 36), M.matte(pot)));
  const leaf = new THREE.SphereGeometry(1, 18, 12);
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 9 - ring * 2; i++) {
    const a = i / (9 - ring * 2) * 6.283 + ring * 0.5, o = mesh(leaf, M.matte([0x6f9f5c, 0x86b56a, 0xa3cc7e][ring]));
    const tilt = 0.55 + ring * 0.35, L = 1.25 - ring * 0.25; o.scale.set(0.34, 0.14, L);
    o.rotation.set(-tilt, a, 0, 'YXZ'); o.position.set(Math.sin(a) * L * 0.75 * Math.cos(tilt), 2 + Math.sin(tilt) * L * 0.8, Math.cos(a) * L * 0.75 * Math.cos(tilt)); g.add(o);
  }
  return g;
}
export function tape(r = 1.6) {
  const g = G(), s = new THREE.Shape();
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, r * 0.9); s.absarc(0, r * 0.95, r, 0, Math.PI, false); s.closePath();
  g.add(mesh(extr(s, 1.1, 0.18, 4), M.paint(0xf2b632), 0, 0.18, -0.55));
  for (const z of [0.76, -0.76]) { const d = mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.08, 40), M.metal(), 0, r, z); d.rotation.x = Math.PI / 2; g.add(d); }
  return g;
}
export const rulerTex = () => canvasTex(1024, 128, (k, W, H) => {
  k.fillStyle = '#f0c983'; k.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { k.fillStyle = `rgba(150,90,40,${Math.random() * 0.12})`; k.fillRect(0, Math.random() * H, W, 1 + Math.random() * 3); }
  k.fillStyle = '#4a2c1a'; k.font = '700 34px "Baloo 2"'; k.textAlign = 'center';
  for (let i = 0; i < 80; i++) { const x = (i + 0.5) * W / 80; k.fillRect(x, 0, 2.5, i % 10 === 0 ? 52 : i % 5 === 0 ? 38 : 24); if (i % 10 === 0) k.fillText(i / 10 + 1, x + 1, 92); }
});

// ---------- Tváre ----------
function eyes(head, skin, iris, z, y, gap, s) {
  const lids = [];
  for (const sd of [-1, 1]) {
    const e = G(); e.position.set(sd * gap, y, z); e.rotation.y = sd * 0.26; head.add(e); e.scale.setScalar(s);
    e.add(sph(0.1, M.paint(0xfffaf2, 1), 0, 0, 0, 1, 1.18, 0.55));
    const pu = G(); e.add(pu); (lids.pups ||= []).push(pu);
    pu.add(sph(0.064, M.paint(iris, 1), -sd * 0.012, -0.004, 0.031, 1, 1.12, 0.5));
    pu.add(sph(0.04, M.paint(0x120c10, 1), -sd * 0.014, -0.004, 0.05, 1, 1.12, 0.4));
    const hl = sph(0.016, M.glow(0xffffff, 1.6), 0.022, 0.034, 0.066); hl.castShadow = false; pu.add(hl); const h2 = sph(0.008, M.glow(0xffffff, 1.1), -0.022, -0.032, 0.066); h2.castShadow = false; pu.add(h2); for (const q of pu.children) q.castShadow = false;
    const lid = mesh(new THREE.SphereGeometry(0.112, 22, 12, 0, 6.2832, 0, 1.45), skin); lid.scale.set(1, 1.18, 0.66); lid.rotation.x = -0.75; e.add(lid);
    lids.push(lid);
  }
  return lids;
}
// Ústa: 0 úsmev, 1 otvorené, 2 smutné; obočie sa dvíha a mračí
function faceParts(head, my, mz, w, c, bc, by, bz, bg) {
  const mouths = [0, 1, 2].map(() => { const g = G(); g.position.set(0, my, mz); head.add(g); return g; }), m = M.matte(c);
  const arc = (r, t, a, rz) => { const o = mesh(new THREE.TorusGeometry(r, t, sg(8, 5), sg(22, 12), a), m); o.rotation.set(0.28, 0, rz); return o; };
  mouths[0].add(arc(w, 0.0125, Math.PI * 0.8, Math.PI + 0.31)); mouths[1].add(sph(w * 0.72, M.matte(0x5b1620), 0, -0.035, -0.008, 1, 1.05, 0.35, 18), sph(w * 0.45, M.fabric(0xe8707a), 0, -0.068, 0.006, 1, 0.6, 0.35, 12), sph(w * 0.5, M.paint(0xfffaf2, 1), 0, 0.012, 0.002, 1.05, 0.32, 0.4, 12)); mouths[2].add(arc(w * 0.75, 0.0125, Math.PI * 0.7, 0.47)); mouths[2].children[0].position.y = -0.1; mouths[2].children[0].rotation.x = -0.1;
  const brows = [-1, 1].map((s) => { const g = G(); g.position.set(s * bg, by, bz); g.rotation.set(0, s * 0.3, 0); const b = mesh(new THREE.CapsuleGeometry(0.018, 0.085, 6, 12), M.matte(bc)); b.rotation.z = Math.PI / 2 - s * 0.14; b.castShadow = false; g.add(b); head.add(g); return g; }); brows.y = by;
  mouths.forEach((o, i) => { o.visible = i === 0; o.traverse((q) => { q.castShadow = false; }); }); return { mouths, brows };
}
const limb = (parent, x, y, z, rot = 0) => { const g = G(); g.position.set(x, y, z); g.rotation.z = rot; parent.add(g); return g; };

export const hq = (f) => { const l = LOD.lod; LOD.lod = 0.75; MQ.hq = true; const r = f(); LOD.lod = l; MQ.hq = false; return r; };
export const makeGombicka = () => hq(buildG), makeDrevko = () => hq(buildD), makeBoss = () => hq(buildB);
export function dressMat(c) {
  const t = canvasTex(256, 256, (k, W) => { k.fillStyle = '#' + new THREE.Color(c).getHexString(); k.fillRect(0, 0, W, W); k.fillStyle = '#fff3e2'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { k.beginPath(); k.arc(x * 64 + (y % 2 ? 48 : 16), y * 64 + 32, 11, 0, 7); k.fill(); } }, true); t.repeat.set(5, 2);
  return hq(() => M.mapped('dress' + c, t, { roughness: 0.95, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.45) }));
}
export const clothMat = (c) => { const m = hq(() => M.fabric(c)); m.side = THREE.DoubleSide; return m; };
function buildG() {
  const root = G(), body = G(); root.add(body);
  const skin = M.fabric(0xf9d2ae).clone(); skin.normalScale.set(0.4, 0.4); skin.roughness = 0.9; const dm = dressMat(0xd8343f);
  // šaty so zvlneným lemom
  const dg = lathe(curve([[0.13, 0.98], [0.2, 0.93], [0.23, 0.8], [0.3, 0.64], [0.43, 0.46], [0.5, 0.36], [0.46, 0.35], [0.2, 0.5]], 34), 72);
  const dp = dg.attributes.position;
  for (let i = 0; i < dp.count; i++) { const y = dp.getY(i), k = Math.max(0, (0.72 - y) / 0.36), a = Math.atan2(dp.getX(i), dp.getZ(i)), w = 1 + Math.sin(a * 9) * 0.075 * k; dp.setX(i, dp.getX(i) * w); dp.setZ(i, dp.getZ(i) * w); }
  dg.computeVertexNormals(); body.add(mesh(dg, dm));
  const hem = new THREE.TorusGeometry(0.47, 0.028, sg(10, 5), sg(60, 12)); const h1 = mesh(hem, M.fabric(0xfff1dc), 0, 0.365, 0); h1.rotation.x = Math.PI / 2; body.add(h1);
  const col = mesh(new THREE.TorusGeometry(0.15, 0.055, sg(12, 5), sg(30, 12)), M.fabric(0xfff1dc), 0, 0.95, 0); col.rotation.x = Math.PI / 2; col.scale.z = 0.8; body.add(col);
  for (const y of [0.82, 0.7]) { const b = button(0.045, 0xffd25c); b.position.set(0, y, y > 0.75 ? 0.215 : 0.262); b.rotation.x = 1.35; body.add(b); }
  const head = limb(body, 0, 1.02, 0);
  head.add(fine(sph(0.34, skin, 0, 0.29, 0, 1.06, 0.98, 0.98, 44)));
  const lids = eyes(head, skin, 0x4d8f4a, 0.292, 0.3, 0.128, 1.12);
  for (const s of [-1, 1]) { const c = sph(0.066, M.fabric(0xf08a80), s * 0.222, 0.185, 0.243, 1, 0.8, 0.35); c.rotation.y = s * 0.7; head.add(c); }
  head.add(sph(0.032, M.fabric(0xeea583), 0, 0.225, 0.337));
  const fc = faceParts(head, 0.182, 0.32, 0.075, 0x9c2f35, 0xb04a1c, 0.455, 0.298, 0.125);
  // priadzové vlasy
  const hair = M.yarn(0xe0702c), cg = new THREE.SphereGeometry(0.365, 40, 22, 0, 6.2832, 0, 1.55);
  const c0 = mesh(scaleUV(cg, 2, 0.8), hair, 0, 0.31, -0.035); c0.rotation.x = -0.46; c0.scale.set(1.07, 1.02, 1.02); head.add(c0);
  for (let i = 0; i < 7; i++) {
    const a = -0.95 + i * 0.316, x = Math.sin(a) * 0.35, z = Math.cos(a) * 0.32;
    head.add(mesh(scaleUV(tube([[x * 0.35, 0.655, z * 0.25], [x * 0.8, 0.62, z * 0.82], [x * 1.04 + 0.02, 0.5, z * 1.04], [x * 1.1 + (i - 3) * 0.012, 0.435, z * 1.0]], 0.052, 16, 10), 1, 0.3), hair));
  }
  for (const s of [-1, 1]) {
    const bun = G(); bun.position.set(s * 0.37, 0.5, -0.08); bun.scale.setScalar(1.05); head.add(bun);
    bun.add(sph(0.15, hair, 0, 0, 0)); 
    for (let i = 0; i < 6; i++) { const t = mesh(new THREE.TorusGeometry(0.142, 0.026, sg(8, 5), sg(26, 12)), hair); t.rotation.set(i * 0.55, i * 0.9, i * 0.3); bun.add(t); }
    const rb = mesh(new THREE.TorusGeometry(0.085, 0.026, sg(8, 5), sg(22, 12)), M.fabric(0x46b3a5), -s * 0.1, -0.06, 0); rb.rotation.y = Math.PI / 2; rb.rotation.x = 0.4; bun.add(rb);
  }
  const big = button(0.125, 0x46b3a5); big.position.set(0.17, 0.62, 0.17); big.rotation.set(0.75, 0, -0.5); head.add(big);
  const arms = [], legs = [];
  const stock = canvasTex(32, 64, (k) => { for (let i = 0; i < 4; i++) { k.fillStyle = i % 2 ? '#fff1dc' : '#46b3a5'; k.fillRect(0, i * 16, 32, 16); } }, true); stock.repeat.set(1, 2);
  for (const s of [-1, 1]) {
    const a = limb(body, s * 0.2, 0.9, 0, s * 0.5); a.add(sph(0.095, dm, 0, -0.02, 0, 1, 0.9, 1)); a.add(cap(0.056, 0.22, skin, 0, -0.17, 0)); a.add(sph(0.078, skin, 0, -0.34, 0)); a.add(sph(0.032, skin, -s * 0.055, -0.31, 0.04)); arms.push(a);
    const l = limb(body, s * 0.13, 0.46, 0); l.add(cap(0.066, 0.24, M.mapped('stock', stock, { roughness: 0.95 }), 0, -0.17, 0));
    l.add(sph(0.105, M.paint(0x6b3a2a, 1), 0, -0.375, 0.045, 0.9, 0.78, 1.42)); legs.push(l);
  }
  const sp = spool(0.17, 0.34, 0xf04f6a); sp.position.set(0, 0.62, -0.38); sp.rotation.z = 0; body.add(sp);
  const st = mesh(new THREE.TorusGeometry(0.235, 0.022, sg(8, 5), sg(40, 12)), M.fabric(0x8a5a35), 0, 0.8, -0.03); st.rotation.x = 1.15; body.add(st);
  const hand = limb(arms[1], 0, -0.38, 0); const hat = limb(head, 0, 0.62, -0.02); compact(root, [body, head, hat, ...arms, ...legs, ...lids, ...lids.pups, ...fc.mouths, ...fc.brows]); return { root, body, head, arms, legs, lids, hand, hat, cloth: dm, ...fc };
}

function buildD() {
  const root = G(), body = G(); root.add(body);
  const wood = M.varnish(0xe8b377), dark = M.varnish(0xa86a3a), blue = M.fabric(0x2f7f96);
  body.add(mesh(lathe(curve([[0, 0.38], [0.2, 0.39], [0.3, 0.5], [0.315, 0.66], [0.28, 0.76]], 24), 40, [5, 1.6]), blue));
  body.add(mesh(lathe(curve([[0.27, 0.74], [0.25, 0.86], [0.17, 0.97], [0.09, 1.0], [0, 1.0]], 20), 40, [1.2, 0.2]), wood));
  const bib = mesh(new THREE.CylinderGeometry(0.268, 0.302, 0.22, 24, 1, true, -0.62, 1.24), blue, 0, 0.81, 0.012); scaleUV(bib.geometry, 1.4, 0.8); blue.side = THREE.DoubleSide; body.add(bib);
  const bt = mesh(new THREE.TorusGeometry(0.312, 0.02, sg(8, 5), sg(40, 12)), M.fabric(0x225f72), 0, 0.7, 0); bt.rotation.x = Math.PI / 2; body.add(bt);
  for (const s of [-1, 1]) {
    body.add(mesh(tube([[s * 0.13, 0.9, 0.252], [s * 0.15, 0.99, 0.13], [s * 0.15, 0.99, -0.08], [s * 0.12, 0.8, -0.27]], 0.026, 18, 8), blue));
    const sc = screw(0.12, 0.05); sc.position.set(s * 0.13, 0.9, 0.18); sc.rotation.x = Math.PI / 2; body.add(sc);
  }
  const pk = mesh(rbox(0.2, 0.13, 0.03, 0.015, 1.5), M.fabric(0x3b94ad), 0, 0.79, 0.293); pk.rotation.x = -0.14; body.add(pk);
  const head = limb(body, 0, 1.02, 0);
  head.add(mesh(lathe(curve([[0, -0.01], [0.16, 0.0], [0.29, 0.1], [0.335, 0.27], [0.3, 0.44], [0.18, 0.55], [0, 0.58]], 34), 44, [1.4, 0.5]), wood));
  const lids = eyes(head, wood, 0x5a3a22, 0.292, 0.3, 0.125, 1.1);
  const nose = mesh(new THREE.CapsuleGeometry(0.045, 0.1, 8, 18), dark, 0, 0.215, 0.365); nose.rotation.x = Math.PI / 2; head.add(nose);
  for (const s of [-1, 1]) { const c = sph(0.055, M.paint(0xe8875f, 0.2), s * 0.225, 0.18, 0.222, 1, 0.8, 0.3); c.rotation.y = s * 0.75; head.add(c); }
  const fc = faceParts(head, 0.155, 0.302, 0.08, 0x5b2d17, 0x6b3c1f, 0.452, 0.292, 0.13);
  // hobliny ako vlasy
  const shav = new THREE.MeshStandardMaterial({ color: 0xf3cf98, roughness: 0.8, side: THREE.DoubleSide, normalMap: wood.normalMap });
  for (let i = 0; i < 13; i++) {
    const a = 0.75 + i / 12 * 4.78, r = 0.31, pts = [];
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    for (let k = 0; k < 16; k++) { const t = k / 15, q = t * 7.5, rr = 0.062 * (1 - t * 0.45); pts.push([x * (1 + 0.06 * t) + Math.cos(q) * rr * Math.cos(a), 0.42 - t * 0.13 + Math.sin(q) * rr, z * (1 + 0.06 * t) - Math.cos(q) * rr * Math.sin(a)]); }
    head.add(mesh(tube(pts, 0.021, 34, 6), shav));
  }
  // náprstok ako čiapka
  const hat = G(); hat.position.set(0.02, 0.45, -0.02); hat.rotation.set(-0.12, 0, -0.14); head.add(hat);
  const dimples = canvasTex(128, 128, (k, W) => { k.fillStyle = '#8080ff'; k.fillStyle = '#fff'; k.fillRect(0, 0, W, W); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 32 + (y % 2 ? 24 : 8), cy = y * 32 + 16, gr = k.createRadialGradient(cx, cy, 1, cx, cy, 11); gr.addColorStop(0, '#222'); gr.addColorStop(1, '#fff'); k.fillStyle = gr; k.beginPath(); k.arc(cx, cy, 11, 0, 7); k.fill(); } }, true);
  dimples.repeat.set(7, 2); dimples.colorSpace = THREE.NoColorSpace;
  hat.add(mesh(lathe(curve([[0.265, 0.09], [0.245, 0.24], [0.19, 0.345], [0.1, 0.385], [0, 0.39]], 26), 44), new THREE.MeshStandardMaterial({ color: 0xe6c069, metalness: 1, roughness: 0.32, bumpMap: dimples, bumpScale: 2.5 })));
  hat.add(mesh(lathe(curve([[0.262, 0.1], [0.292, 0.07], [0.31, 0.03], [0.292, -0.005], [0.255, 0.0]], 16), 44), M.metal(0xe6c069, 0.3)));
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const a = limb(body, s * 0.27, 0.89, 0, s * 0.32); a.add(sph(0.078, dark, 0, 0, 0)); a.add(cap(0.05, 0.2, wood, 0, -0.15, 0)); a.add(sph(0.086, dark, 0, -0.33, 0)); a.add(sph(0.034, dark, -s * 0.06, -0.3, 0.045)); arms.push(a);
    const l = limb(body, s * 0.14, 0.44, 0); l.add(cap(0.082, 0.16, blue, 0, -0.11, 0)); l.add(cap(0.052, 0.1, wood, 0, -0.26, 0));
    l.add(sph(0.118, M.paint(0xd9572f, 1), 0, -0.36, 0.05, 0.92, 0.76, 1.42)); legs.push(l);
  }
  const gun = G(); gun.position.set(0, -0.36, 0.05); arms[1].add(gun);
  const gb = mesh(lathe(curve([[0.03, -0.16], [0.075, -0.14], [0.08, 0.05], [0.055, 0.12], [0.075, 0.25], [0.05, 0.26]], 24), 24), M.metal(0xd98d4a, 0.3)); gb.rotation.x = Math.PI / 2; gun.add(gb);
  gun.add(cap(0.03, 0.08, dark, 0, -0.08, -0.05));
  const qv = mesh(lathe(curve([[0, 0], [0.1, 0.01], [0.115, 0.3], [0.13, 0.32], [0.11, 0.33], [0.1, 0.25], [0, 0.24]], 24), 24, [2, 0.6]), M.fabric(0x8a5a35), 0.09, 0.6, -0.34); qv.rotation.z = -0.35; body.add(qv);
  for (let i = 0; i < 4; i++) { const n = nail(0.36); n.scale.set(0.24, 1, 0.24); n.position.set(0.2 + (i % 2) * 0.07, 0.96 + i * 0.012, -0.37 + (i >> 1) * 0.06); n.rotation.z = -0.35; body.add(n); }
  const hand = limb(gun, 0, 0, 0.26); compact(root, [body, head, hat, ...arms, ...legs, ...lids, ...lids.pups, ...fc.mouths, ...fc.brows]); return { root, body, head, arms, legs, lids, hand, hat, cloth: blue, ...fc };
}

// Procedurálna animácia: beh, skok, dopad, kývanie, žmurkanie
export class Anim {
  constructor(m) { this.m = m; this.ph = 0; this.sq = 0; this.sv = 0; this.blink = 2; this.aim = 0; this.spin = 0; this.t = Math.random() * 9; this.run = 0; this.wave = 0; this.joy = 0; this.still = 0; this.ly = 0; this.lx = 0; this.fid = 0; this.br = 0; }
  update(dt, s) {
    const { m } = this; this.t += dt;
    const sp = Math.min(1, s.speed / 6.6); this.run += ((s.grounded ? sp : 0) - this.run) * Math.min(1, dt * 12);
    this.ph += dt * (5 + sp * 11.5) * (sp > 0.05 ? 1 : 0);
    this.sv += (-this.sq * 260 - this.sv * 17) * dt; this.sq += this.sv * dt;
    const st = THREE.MathUtils.clamp(this.sq + (s.grounded ? 0 : s.vy * 0.009), -0.3, 0.3);
    m.body.scale.set(1 - st * 0.55, 1 + st, 1 - st * 0.55);
    const r = this.run, sn = Math.sin(this.ph), idle = Math.sin(this.t * 2.2);
    m.body.position.y = Math.abs(Math.cos(this.ph)) * 0.09 * r + (1 - r) * (idle * 0.008);
    this.spin = Math.max(0, this.spin - dt * 2.3);
    m.body.rotation.set(r * 0.17 + (s.swing ? s.lean || 0 : 0) - (this.spin > 0 ? (1 - this.spin) * 6.283 * -1 : 0), sn * 0.12 * r, sn * 0.05 * r);
    const air = s.grounded ? 0 : 1;
    m.legs[0].rotation.x = sn * 0.95 * r + air * (s.swing ? 0.5 : 0.55); m.legs[1].rotation.x = -sn * 0.95 * r - air * (s.swing ? -0.3 : 0.45);
    this.aim += ((s.aim ? 1 : 0) - this.aim) * Math.min(1, dt * 16); this.wave = Math.max(0, this.wave - dt);
    const w = Math.min(1, this.wave * 3);
    m.arms[0].rotation.x = (-sn * 0.9 * r - air * 0.6) * (1 - w) ; m.arms[0].rotation.z = -0.4 - air * 0.9 - idle * 0.03 - w * (1.9 + Math.sin(this.t * 14) * 0.35);
    const up = s.swing ? -3.0 : -1.55 - (s.pitch || 0);
    m.arms[1].rotation.x = THREE.MathUtils.lerp(sn * 0.9 * r - air * 0.6, up, this.aim); m.arms[1].rotation.z = THREE.MathUtils.lerp(0.4 + air * 0.9 + idle * 0.03, 0.05, this.aim);
    m.head.rotation.x = -r * 0.1 + idle * 0.02 - air * s.vy * 0.012; m.head.rotation.z = Math.sin(this.t * 0.9) * 0.05 * (1 - r) - sn * 0.03 * r; m.head.rotation.y = Math.sin(this.t * 0.55) * 0.2 * (1 - r) * (1 - this.aim);
    // pohľad na spoluhráča, nečinnosť, radosť a mimika
    const free = (1 - r) * (1 - this.aim) * (s.grounded ? 1 : 0.3), lk = Math.min(1, dt * 6), LY = s.look ? s.look[0] : 0, LX = s.look ? s.look[1] : 0; this.ly += (LY - this.ly) * lk; this.lx += (LX - this.lx) * lk; const q = this.ly ? free : 0; m.head.rotation.y = m.head.rotation.y * (1 - Math.min(1, Math.abs(this.ly) * 3) * free) + this.ly * 0.75 * q; m.head.rotation.x += this.lx * 0.7 * free;
    this.still = sp < 0.05 && s.grounded && !s.aim && !w ? this.still + dt : 0; const F = this.still > 5 ? (this.still - 5) % 7 : 0, kind = Math.floor((this.still - 5) / 7) % 3, e = F > 0 && F < 2.6 ? Math.sin(F / 2.6 * Math.PI) : 0;
    if (e && !this.joy) { if (kind === 0) { m.arms[0].rotation.x -= e * 2.9; m.arms[1].rotation.x -= e * 2.9; m.body.scale.y += e * 0.05; m.head.rotation.x -= e * 0.35; } if (kind === 1) { m.legs[1].rotation.x = -Math.abs(Math.sin(F * 9)) * 0.32 * e; m.arms[0].rotation.z = -0.95 * e - 0.4 * (1 - e); m.arms[0].rotation.x = -0.5 * e; } if (kind === 2) { m.body.rotation.y += Math.sin(F * 2.4) * 0.5 * e; m.head.rotation.y += Math.sin(F * 2.4) * 0.5 * e; } }
    if (this.joy > 0) { this.joy = Math.max(0, this.joy - dt); const h = Math.abs(Math.sin(this.t * 7.5)), k = Math.min(1, this.joy * 3); m.body.position.y += h * 0.42 * k; m.body.rotation.y += Math.sin(this.t * 3.7) * 0.5 * k; m.body.rotation.z += Math.sin(this.t * 7.5) * 0.1 * k; for (const [i, sd] of [[0, -1], [1, 1]]) { m.arms[i].rotation.x = -0.25 * k; m.arms[i].rotation.z = sd * (2.45 + Math.sin(this.t * 15 + i) * 0.3) * k; } m.legs[0].rotation.x = h * 0.4 * k; m.legs[1].rotation.x = -h * 0.4 * k; }
    const mo = s.sad ? 2 : this.joy > 0 || s.scared || (!s.grounded && s.vy < -9) || this.spin > 0.2 ? 1 : 0; m.mouths.forEach((o, i) => { o.visible = i === mo; }); if (mo === 1) m.mouths[1].scale.setScalar(s.scared ? 1.15 : 0.95 + Math.sin(this.t * 11) * 0.08);
    this.br += ((s.sad ? -1 : s.scared || this.joy > 0 ? 1 : s.aim ? -0.6 : 0) - this.br) * Math.min(1, dt * 10); m.brows.forEach((b, i) => { const d = i ? 1 : -1; b.position.y = m.brows.y + this.br * (this.br > 0 ? 0.04 : s.sad ? 0.004 : 0.03); b.rotation.z = s.sad ? d * -0.42 : this.br < 0 ? d * -this.br * 0.45 : 0; });
    m.lids.pups.forEach((o) => { o.position.x = this.ly * 0.026 * free + Math.sin(this.t * 0.55) * 0.012 * (1 - Math.min(1, Math.abs(this.ly) * 3)); o.position.y = -this.lx * 0.02 * free; });
    this.blink -= dt; if (this.blink < -0.14) this.blink = 1.5 + Math.random() * 3.5;
    const c = this.blink < 0 ? 0.9 : s.sad ? -0.35 : s.scared ? -0.95 : -0.75; m.lids.forEach((l) => { l.rotation.x += (c - l.rotation.x) * Math.min(1, dt * 32); });
  }
  hit(v) { this.sv -= v; }
}

// ---------- Boss: zošívačka Cvakoš ----------
function buildB() {
  const root = G(), body = G(); root.add(body);
  const red = M.paint(0xc92f36, 1), dk = M.paint(0x3a2230, 0.8), met = M.metal(0xdfe3e8, 0.25);
  const base = mesh(rbox(2.5, 0.5, 7, 0.24, 0.2), dk, 0, 0.3, 0); body.add(base);
  body.add(mesh(rbox(1.5, 0.14, 1.5, 0.06), met, 0, 0.58, 2.5));
  for (const s of [-1, 1]) { const g = gear(0.72, 10, 0.2, M.metal(0xe2b050, 0.35)); g.rotation.y = Math.PI / 2; g.position.set(s * 1.32 - 0.1, 1.05, -2.6); body.add(g); }
  const jaw = G(); jaw.position.set(0, 1.0, -2.7); body.add(jaw);
  const s = new THREE.Shape(); s.moveTo(-0.7, -0.2); s.bezierCurveTo(-1.1, 0.7, -0.7, 1.5, 0.4, 1.7); s.bezierCurveTo(2.4, 2.0, 4.7, 1.9, 5.7, 1.25); s.bezierCurveTo(6.2, 0.9, 6.15, 0.3, 5.95, 0.12); s.lineTo(-0.3, 0.1); s.closePath();
  const topG = extr(s, 1.75, 0.3, 6), top = mesh(topG, red); top.rotation.y = -Math.PI / 2; top.position.set(0.875, 0.12, 0); jaw.add(top);
  jaw.add(mesh(rbox(1.25, 0.42, 5.8, 0.1), met, 0, -0.02, 2.95));
  for (let i = 0; i < 7; i++) { const t = mesh(new THREE.ConeGeometry(0.11, 0.42, 12), met, -0.48 + i * 0.16, -0.36, 5.75); t.rotation.x = Math.PI; jaw.add(t); }
  const ey = [];
  for (const q of [-1, 1]) {
    const e = G(); e.position.set(q * 0.55, 1.75, 4.65); jaw.add(e);
    e.add(sph(0.52, M.paint(0xfff6e6, 1), 0, 0, 0)); e.add(sph(0.27, M.paint(0xf0a020, 1), 0, 0.04, 0.33, 1, 1, 0.6)); e.add(sph(0.14, M.paint(0x140c10, 1), 0, 0.04, 0.46, 1, 1, 0.5));
    const h = sph(0.055, M.glow(0xffffff, 1.6), 0.1, 0.18, 0.5); h.castShadow = false; e.add(h);
    const lid = mesh(new THREE.SphereGeometry(0.56, 28, 14, 0, 6.2832, 0, 1.45), red); lid.rotation.set(0.05, 0, -q * 0.32, 'ZXY'); e.add(lid); ey.push(lid);
    const br = mesh(new THREE.CapsuleGeometry(0.11, 0.62, 8, 16), dk, q * 0.02, 0.52, 0.3); br.rotation.z = Math.PI / 2 + q * 0.42; e.add(br);
  }
  // pružina = slabé miesto
  const spring = G(); spring.position.set(0, 0.6, 0.6); body.add(spring);
  const pts = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 6 * 6.283; pts.push([Math.cos(a) * 0.42, i / 90 * 2.1, Math.sin(a) * 0.42]); }
  spring.add(mesh(tube(pts, 0.07, 160, 8), met));
  const core = mesh(new THREE.SphereGeometry(0.33, 24, 18), new THREE.MeshStandardMaterial({ color: 0x300800, emissive: 0xff7a1a, emissiveIntensity: 3 }), 0, 1.0, 0, false); spring.add(core);
  const hook = mesh(new THREE.TorusGeometry(0.34, 0.1, sg(12, 5), sg(28, 12)), M.metal(0xe8bd55, 0.28), 0, 2.45, 2.1); hook.rotation.y = Math.PI / 2; jaw.add(hook);
  compact(root, [body, jaw, spring, core, hook, ...ey]); return { root, body, jaw, lids: ey, spring, core, hook };
}

// ---------- Spoločné pre všetky levely ----------
export function thimble(r = 0.42) {
  const m = M.metal(0xeef2f8, 0.18), g = G(); g.add(mesh(lathe(curve([[r * 0.95, -r], [r * 1.05, -r * 0.85], [r * 0.9, -r * 0.6], [r * 0.82, r * 0.4], [r * 0.55, r * 0.95], [0, r * 1.05]], 26), 26), m));
  for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + k * 0.35; g.add(sph(r * 0.09, M.metal(0x9fb0c8, 0.4), Math.cos(a) * r * (0.87 - k * 0.04), r * (-0.25 + k * 0.4), Math.sin(a) * r * (0.87 - k * 0.04), 1, 1, 1, 8)); }
  return compact(g, []);
}
export function shavings(k, x0, x1, z0, z1, y, n, c = 0xf0c78c) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) k.add(mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.2, 12, 1, true, 0, 4.4 + Math.random()), m), THREE.MathUtils.lerp(x0, x1, Math.random()), y + 0.13, THREE.MathUtils.lerp(z0, z1, Math.random()), Math.random() * 6, Math.PI / 2, 0, 0.6 + Math.random() * 0.7);
}
export { sph, cap, G as group };
