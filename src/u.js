// Spoločné stavebné kamene úloh: tvary, brány, nosenie vecí, sedadlá a čítanie ovládania oboch hráčov.
import * as THREE from 'three';
import { M } from './materials.js';
import { canvasTex } from './textures.js';
import { rbox, mesh, compact, extr } from './geo.js';
import * as P from './models.js';
import { V, near } from './kit.js';
export { THREE, M, canvasTex, rbox, mesh, compact, extr, P, V, near }; export const { sph } = P;
export const PI = Math.PI, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, NAME = { d: 'Drevko', g: 'Gombička' }, CC = { d: 0x3fa8c4, g: 0xe8505a }, oth = (w) => (w === 'd' ? 'g' : 'd');
export const grp = (...a) => { const g = new THREE.Group(); a.forEach((o) => o && g.add(o)); return g; };
export const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s !== 1) o.scale.setScalar(s); return o; };
export const cy = (r0, r1, h, m, x = 0, y = 0, z = 0, n = 18) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), m, x, y, z);
export const bx = (w, h, d, m, x = 0, y = 0, z = 0, r = 0.08) => mesh(rbox(w, h, d, r), m, x, y, z);
export const tor = (R, r, m, x = 0, y = 0, z = 0, n = 32) => mesh(new THREE.TorusGeometry(R, r, 8, n), m, x, y, z);
export const both = (k) => [k.w.chars.d, k.w.chars.g], ok = (c) => !c.dead && !c.dn, dst = (c, k, x, z) => Math.hypot(c.b.p.x - x, c.b.p.z - k.z - z);
export const diff = (k, e, n, h) => (k.w.easy ? e : k.w.hard ? h : n);
export const own = (m) => { m.userData.own = 1; return m; };
// obrázok na ploche; draw(ctx, w, h)
export const pic = (w, h, draw, o = {}) => { const q = o.px || 96, W = Math.round(w * q), H = Math.round(h * q), t = canvasTex(W, H, (c) => draw(c, W, H)), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, transparent: !!o.tr, alphaTest: o.tr ? 0.35 : 0, side: o.two ? THREE.DoubleSide : THREE.FrontSide, ...(o.glow ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow } : {}) }); own(m); return mesh(new THREE.PlaneGeometry(w, h), m, 0, 0, 0, !!o.sh); };
export const text = (t, h, o = {}) => pic(h * (o.w || Math.max(1, t.length * 0.72)), h, (c, W, H) => { if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H); } c.font = `800 ${H * (o.fs || 0.86)}px "Baloo 2",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (o.line) { c.lineWidth = H * 0.12; c.lineJoin = 'round'; c.strokeStyle = o.line; c.strokeText(t, W / 2, H * 0.56); } c.fillStyle = o.c || '#3a2418'; c.fillText(t, W / 2, H * 0.56); }, { tr: !o.bg, px: o.px || 96, glow: o.glow, two: o.two });
export const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
// hrany stlačení oboch hráčov, číta sa raz za krok hostiteľa
export const pads = (k) => { let l = null; return () => { const o = {}; for (const w of ['d', 'g']) { const q = k.w.chars[w].ctl, p = l?.[w] || q; o[w] = { x: q.x, z: q.z, a: q.a, j: q.j, A: Math.max(0, q.an - p.an), J: Math.max(0, q.jn - p.jn) }; } l = { d: { an: k.w.chars.d.ctl.an, jn: k.w.chars.d.ctl.jn }, g: { an: k.w.chars.g.ctl.an, jn: k.w.chars.g.ctl.jn } }; return o; }; };
// brána cez celú cestu; v = 0 zavretá, 1 otvorená
export function gate(k, z, w = 8, o = {}) {
  const wd = M.varnish(o.wood || k.th.wood || 0x9a5f34), gold = M.metal(0xe2b050, 0.35), H = o.h || 4.2; for (const s of [-1, 1]) { k.add(cy(0.42, 0.5, H + 0.8, wd), s * (w / 2 + 0.3), (H + 0.8) / 2, z); k.add(sph(0.5, gold, 0, 0, 0), s * (w / 2 + 0.3), H + 1.1, z); k.cyl(s * (w / 2 + 0.3), z, 0.5, 0, H + 1); const e = 9 - w / 2 - 0.8; if (e > 0.6) { k.add(bx(e, H * 0.72, 0.5, wd), s * (w / 2 + 0.8 + e / 2), H * 0.36, z); k.box(s > 0 ? w / 2 + 0.6 : -9, s > 0 ? 9 : -w / 2 - 0.6, 0, 8, z - 0.3, z + 0.3, { wall: 1 }); } }
  const g = grp(bx(w, H, 0.4, M.paint(o.c || k.th.barC || 0x3a4f8f, 0.7), 0, H / 2, 0, 0.16)); for (const y of [0.18, 0.82]) g.add(bx(w - 0.3, 0.28, 0.56, gold, 0, H * y, 0)); for (let i = 0; i < 5; i++) g.add(sph(0.15, gold, (i - 2) * w / 5.2, H * 0.5, 0.22)); if (o.face) g.add(at(o.face, 0, H * 0.5, 0.26)); const d = k.dyn(compact(g, []), 0, 0, z), c = k.box(-w / 2, w / 2, 0, 9, z - 0.3, z + 0.3, { wall: 1 });
  return (v) => { const e = v * v * (3 - 2 * v); d.position.y = -e * (H + 0.2); d.visible = v < 0.99; c.on = v < 0.8; };
}
// most, ktorý sa rozvinie od začiatku ku koncu
export function roll(k, x0, x1, za, zb, o = {}) {
  const L = Math.abs(za - zb), w = x1 - x0, x = (x0 + x1) / 2, g = grp(bx(w, 0.22, L, o.m || M.fabric(o.c || 0xb8433f), 0, -0.13, -L / 2, 0.06)); for (const s of [-1, 1]) g.add(bx(0.16, 0.05, L, M.yarn(o.c2 || 0xe2b050), s * (w / 2 - 0.3), 0, -L / 2, 0.02)); compact(g, []); k.dyn(g, x, o.y || 0, za); const r = k.dyn(compact(grp(at(cy(0.55, 0.55, w, o.m || M.fabric(o.c || 0xb8433f)), 0, 0, 0, 0, 0, PI / 2), at(cy(0.2, 0.2, w + 0.5, M.metal(0xe2b050, 0.35)), 0, 0, 0, 0, 0, PI / 2)), []), x, 0, za), c = k.box(x0, x1, (o.y || 0) - 0.5, o.y || 0, za + 0.4, zb - 0.4); c.on = false;
  return (v) => { g.visible = v > 0.01; g.scale.z = Math.max(0.01, v); r.position.set(x, (o.y || 0) + 0.3 * (1 - v), za - L * v); r.rotation.x = -v * L * 1.6; r.scale.y = r.scale.z = 1 - v * 0.72; c.on = v > 0.97; };
}
// svietiaca značka na zemi
export const mark = (k, x, z, r, c, y = 0) => { const m = own(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0.8, depthWrite: false })), g = k.dyn(mesh(new THREE.RingGeometry(r * 0.84, r, 44).rotateX(-PI / 2), m, 0, 0, 0, false), x, y + 0.06, z); g.receiveShadow = false; return { g, m, set(on, t = 0) { g.visible = !!on; const q = 1 + Math.sin(t * 4) * 0.05; g.scale.set(q, 1, q); } }; };
// šípka poskakujúca nad miestom
export const arrow = (k, c = 0xffd860) => { const g = k.dyn(compact(grp(at(mesh(new THREE.ConeGeometry(0.34, 0.6, 18), M.glow(c, 1.5)), 0, 0, 0, PI), cy(0.12, 0.12, 0.5, M.glow(c, 1.5), 0, 0.5, 0)), [])); g.traverse((o) => { o.castShadow = false; }); return (on, x, y, z, t) => { g.visible = !!on; if (on) { g.position.set(x, y + Math.sin(t * 5) * 0.2, z); g.rotation.y = t * 2; } }; };
// Nosenie vecí. defs: [{ o, x, y, z, who }]; place(i, who, bod) vráti polohu, 'back' alebo nič (položí sa na zem)
export function haul(k, S, defs, o = {}) {
  const n = defs.length, id = o.id || 'i', wp = (p) => (p === k.w.chars.d.b.p ? 'd' : p === k.w.chars.g.b.p ? 'g' : ''); S.h = Array(n).fill(''); S.ip = defs.map((d) => [d.x, d.y || 0, d.z]); const of = (s, w) => s.h.indexOf(w);
  defs.forEach((d, i) => { k.dg.add(d.o); }); const ts = defs.map((d, i) => k.target({ id: id + i, kind: 'tap', who: d.who || '', pos: V(d.x, (d.y || 0) + 0.7, d.z), range: 3.6, label: o.label || 'Zober', ok: (p, s) => !s.h[i] && of(s, wp(p)) < 0 && (!o.can || o.can(i, s, wp(p))) && Math.hypot(p.x - s.ip[i][0], p.z - k.z - s.ip[i][2]) < 2.2 && Math.abs(p.y - k.y - s.ip[i][1]) < 2.2 }));
  const dr = ['d', 'g'].map((w) => k.target({ id: 'put' + w, kind: 'tap', who: w, pos: V(0, 1, 0), range: 9, label: o.put || 'Polož', ok: (p, s) => of(s, w) >= 0 && (!o.canPut || o.canPut(of(s, w), s, w, k.lp(p))) }));
  return { of, ts, use(q, w, s) { if (q === 'put' + w) { const i = of(s, w); if (i < 0) return false; const c = k.w.chars[w], l = k.lp(c.b.p), r = o.place?.(i, w, l, s); if (r === 'keep') return true; s.h[i] = ''; if (r === 'back') s.ip[i] = [defs[i].x, defs[i].y || 0, defs[i].z]; else if (Array.isArray(r)) s.ip[i] = r; else s.ip[i] = [l.x + Math.sin(c.b.yaw) * 0.9, Math.max(l.y, o.minY ?? 0), l.z + Math.cos(c.b.yaw) * 0.9]; return true; } if (q.startsWith(id) && /^\d+$/.test(q.slice(id.length))) { const i = +q.slice(id.length); if (!s.h[i] && of(s, w) < 0) { s.h[i] = w; o.pick?.(i, w, s); } return true; } return false; },
    host(dt, s) { for (const w of ['d', 'g']) { const i = of(s, w); if (i >= 0 && !ok(k.w.chars[w])) { s.h[i] = ''; s.ip[i] = [defs[i].x, defs[i].y || 0, defs[i].z]; } } },
    tick(s) { defs.forEach((d, i) => k.setPos(ts[i], s.ip[i][0], s.ip[i][1] + 0.7, s.ip[i][2])); ['d', 'g'].forEach((w, j) => { const l = k.lp(k.w.chars[w].b.p); k.setPos(dr[j], l.x, l.y + 2.1, l.z); }); },
    view(dt, s, t) { defs.forEach((d, i) => { const w = s.h[i]; if (w === 'd' || w === 'g') { const c = k.w.chars[w]; d.o.position.set(c.vis.x, c.vis.y - k.y + (o.up || 2.35) + Math.sin(t * 9) * 0.04, c.vis.z - k.z); d.o.rotation.y = c.b.yaw; } else { const q = s.ip[i], e = 1 - Math.exp(-dt * 14); d.o.position.x += (q[0] - d.o.position.x) * e; d.o.position.y += (q[1] - d.o.position.y) * e; d.o.position.z += (q[2] - d.o.position.z) * e; } }); } };
}
// Sedadlo pre jedného: sadne si tlačidlom, vstane skokom. s[key] je 1, keď sedí.
export const chairs = (k, list) => { list.forEach((q) => k.spot(q.key, q.who, q.x, q.y || 0, q.z, q.r || 1.7, q.label || 'Sadni', (s) => !s[q.key] && (!q.ok || q.ok(s)))); return { use(id, w, s) { const q = list.find((e) => e.key === id); if (!q) return false; s[q.key] = 1; return true; }, host(I, s) { for (const q of list) if (s[q.key] && ((I[q.who].J && !q.stay) || (q.ok && !q.ok(s)) || !ok(k.w.chars[q.who]))) s[q.key] = 0; }, seat(c, s) { const q = list.find((e) => e.who === c.who && s[e.key]); return q ? [q.x, (q.y || 0) + (q.sy || 0), q.z, q.yaw ?? PI] : null; }, on: (w, s) => list.find((e) => e.who === w && s[e.key]) }; };
export const face = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
export const ease = (v) => v * v * (3 - 2 * v);
export const go1 = (v, on, dt, up = 1, dn = up) => clamp(v + (on ? up : -dn) * dt, 0, 1);
// Posádka: obaja si sadnú na svoje miesto, úloha sa ovláda páčkou a tlačidlom, po skončení ich vysadí. pos(w, s) = kde sedia počas úlohy
export function crew(k, o) {
  // LV: kto sedel, toho po skončení ešte tri kroky držíme na výstupe, aj keď pri výpadku siete celý výskok zmeškal
  const LV = { d: 0, g: 0 }, { d, g, out, pos, label = 'Nastúp' } = o, W = ['d', 'g'], P = { d, g }; W.forEach((w) => { k.spot('sit' + w, w, P[w][0], P[w][2] || 0, P[w][1], 1.9, label, (s) => !s.cr[w] && !s.cx); }); const pt = [mark(k, d[0], d[1], 1.1, CC.d, d[2] || 0), mark(k, g[0], g[1], 1.1, CC.g, g[2] || 0)];
  return { state: { cr: { d: 0, g: 0 }, cx: 0, cgo: 0 }, use(id, w, s) { if (id !== 'sit' + w) return false; s.cr[w] = 1; k.emit('nail'); return true; },
    // vráti true, keď obaja sedia a úloha beží
    host(dt, s, done) { if (!s.cgo && s.cr.d && s.cr.g) { s.cgo = 1; k.emit('good', 0.1); } if (done && s.cgo && s.cx < 1) { s.cx = Math.min(1, s.cx + dt * 0.8); if (s.cx >= 1) s.cr = { d: 0, g: 0 }; } return s.cgo && !done; },
    seat(c, s) { const w = c.who; if (!s.cr[w]) { if (!LV[w] || s.cx < 1) { LV[w] = 0; return null; } LV[w]--; const b = out[w]; return [b[0], b[2] || 0, b[1], PI]; } LV[w] = 3; const a = s.cgo ? pos(w, s) : [P[w][0], P[w][2] || 0, P[w][1], PI], e = ease(clamp(s.cx, 0, 1)); if (!e) return a; const b = out[w]; return [lerp(a[0], b[0], e), lerp(a[1], b[2] || 0, e) + Math.sin(e * PI) * 2.5, lerp(a[2], b[1], e), PI]; },
    solve(s) { s.cgo = 1; s.cx = 1; s.cr = { d: 0, g: 0 }; }, view(s, t) { W.forEach((w, i) => pt[i].set(!s.cr[w] && !s.cx, t)); }, on: (s) => !!s.cgo && !s.cx,
    *sit(h, S) { if (S().cgo) return; yield* h.go(P[h.who][0], P[h.who][1]); yield* h.tap('sit' + h.who, () => S().cr[h.who]); h.stop(); yield* h.wait(() => S().cgo); }, *leave(h, S) { h.i.act = h.i.jump = h.i.held = false; h.stop(); yield* h.wait(() => S().cx >= 1 && !S().cr[h.who]); } };
}
// smer páčky v štyroch smeroch: 0 vľavo, 1 hore, 2 vpravo, 3 dole, -1 nič
export const dir4 = (q, m = 0.5) => (Math.hypot(q.x, q.z) < m ? -1 : Math.abs(q.x) > Math.abs(q.z) ? (q.x < 0 ? 0 : 2) : q.z < 0 ? 1 : 3);
export const V4 = [[-1, 0], [0, -1], [1, 0], [0, 1]];
// inštancie s farbou: set(i, x, y, z, mierka, farba, ry)
export function many(k, geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n), a = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(0, 0, 0), s = V(1, 1, 1), c = new THREE.Color(); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; for (let i = 0; i < n; i++) m.setColorAt(i, c.set(0xffffff)); k.dyn(m); return { m, set(i, x, y, z, sc = 1, col, ry = 0, rx = 0, rz = 0) { p.set(x, y, z); if (Array.isArray(sc)) s.set(...sc); else s.setScalar(Math.max(0.0001, sc)); m.setMatrixAt(i, a.compose(p, q.setFromEuler(e.set(rx, ry, rz)), s)); if (col !== undefined) m.setColorAt(i, c.set(col)); }, hide(i) { this.set(i, 0, -80, 0, 0.0001); }, up() { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }; }
