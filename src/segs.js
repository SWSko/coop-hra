// Úlohy. Dĺžky a súradnice sú lokálne: úsek začína na z=0 a pokračuje do záporných z.
import * as THREE from 'three';
import { M } from './materials.js';
import { rbox, lathe, curve, mesh, worldUV, compact, extr } from './geo.js';
import { canvasTex } from './textures.js';
import * as P from './models.js';
import { V, BLUE, RED, near } from './kit.js';
import { bossSeg } from './bosses.js';
import { N } from './segs2.js';
import { C } from './segs3.js';
import { TASKS } from './tasks.js';

const grp = (...a) => { const g = new THREE.Group(); a.forEach((o) => g.add(o)); return g; };
const colr = (w) => (w === 'd' ? BLUE : RED);
const NAME = { d: 'Drevko', g: 'Gombička' }, GEN = { d: 'Drevka', g: 'Gombičku' };
const easy = (k) => k.w.solo ? 1.7 : 1;

// Most, ktorý sa sklopí z druhej strany. s.br: 0..1
export function bridge(k, za, zb, x = 3.7) {
  const L = Math.abs(zb - za) + 0.3, g = k.dyn(new THREE.Group(), x, -0.16, zb); const m = k.th.bridge(L); m.position.z = L / 2; g.add(m);
  for (const s of [-1, 1]) { const h = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16), M.metal(0xe2b050)); h.rotation.z = Math.PI / 2; h.position.set(s * 1.1, 0.05, 0); g.add(h); }
  const c = k.box(x - 1.5, x + 1.5, -0.32, 0, za + 0.2, zb, { on: false });
  k.add(P.spool(1, 2.3, colr(k.ho)), 6.4, 0, zb - 5.5); k.cyl(6.4, zb - 5.5, 1, 0, 2.5); k.hold('br', 6.4, 3.4, zb - 5.5, (p, s) => !s.br && k.lp(p).z < zb + 1);
  return { host(dt, s) { if (!s.br && k.held('br')) s.br = 0.001; if (s.br > 0 && s.br < 1) { s.br = Math.min(1, s.br + dt * 0.95); if (s.br === 1) k.emit('thud', 0.55, x, 0.2, za, 0xf0d0a0, 16); } }, tick(s) { c.on = s.br > 0.97; }, view(s) { g.rotation.x = -Math.PI / 2 * 0.96 * (1 - (s.br < 1 ? s.br * s.br : 1)); } };
}
// Srdcová brána na konci úlohy. s.op otvára, s.dr je priebeh
export function heartDoor(k, z, w = 7.35) {
  const hs = [-1, 1].map((q) => { const g = k.dyn(new THREE.Group(), q * w, 0, z); g.add(mesh(rbox(w, 6, 0.5, 0.24, 0.14, 'x'), M.varnish(q < 0 ? 0x8fb6b4 : 0xdb9a80), -q * w / 2, 3, 0));
    const h = new THREE.Shape(); h.moveTo(0, -1.5); h.bezierCurveTo(-0.5, -0.9, -1.75, -0.2, -1.6, 0.75); h.bezierCurveTo(-1.45, 1.5, -0.4, 1.6, 0, 0.75); h.closePath(); const he = extr(h, 0.16, 0.05, 3); const m = M.paint(q < 0 ? BLUE : RED, 1), o = mesh(he, m, -q * (w - 0.02), 3.2, 0.22); if (q > 0) { o.rotation.y = Math.PI; o.position.z = 0.44; } g.add(o);
    for (let i = 0; i < 2; i++) g.add(mesh(rbox(w * 0.87, 0.5, 0.2, 0.08), M.metal(0xe2b050, 0.35), -q * w / 2, 1 + i * 4.1, 0.3)); compact(g, []); return g; });
  const c = k.box(-10, 10, 0, 9, z - 0.3, z + 0.3, { wall: true });
  return { host(dt, s) { if (s.op && s.dr < 1) s.dr = Math.min(1, s.dr + dt * 0.6); }, tick(s) { c.on = s.dr < 0.6; }, view(s) { const a = THREE.MathUtils.smootherstep(s.dr, 0, 1) * 1.9; hs[0].rotation.y = a; hs[1].rotation.y = -a; } };
}
function plate(k, x, z, col, y = 0, r = 1.25) {
  k.add(mesh(lathe(curve([[0, 0], [r * 1.28, 0], [r * 1.32, 0.12], [r * 1.08, 0.18], [0, 0.16]], 20), 36), M.metal(0xd9dde2, 0.3)), x, y, z);
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, emissive: col, emissiveIntensity: 0.15 }), g = k.dyn(mesh(lathe(curve([[0, 0], [r, 0], [r, 0.18], [r * 0.84, 0.32], [0, 0.38]], 18), 36), m), x, y + 0.1, z); g.userData.own = 1;
  return (on, dt, t) => { g.position.y += ((on ? y - 0.13 : y + 0.1) - g.position.y) * Math.min(1, dt * 18); m.emissiveIntensity = on ? 1.4 : 0.18 + 0.12 * Math.sin(t * 4); };
}
const pulley = (k, x, z, id, ok, prog) => { k.add(mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.2, 14), M.varnish(0x9a5f34)), x - 0.4, 2.1, z); const g = k.dyn(P.gear(0.75, 12, 0.22, M.metal(0xe2b050, 0.35)), x - 0.4, 4.3, z); g.rotation.y = Math.PI / 2; k.cyl(x - 0.4, z, 0.25, 0, 4); k.hold(id, x + 0.5, 3.1, z, ok, { prog }); return g; };

export const B = {
  // Rozcvička na stole (pôvodný začiatok Dielne)
  desk(k) {
    k.floor(-8.4, 8.4, 6, -24); const bk = (x, z, w, h, d, c, i, y = 0) => { k.add(P.book(w, h, d, c, i), x, y, z); k.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2 + 0.1); };
    k.cp(0, 0, -1); bk(3.4, -7.2, 5, 0.9, 3.4, 0x2f7f86, 0); bk(-4.4, -11, 5.4, 1.1, 3.6, 0xb8433f, 1); bk(-4.2, -15.4, 8, 1.3, 4, 0x3e5f8a, 2); bk(4.2, -15.4, 8, 1.3, 4, 0xc78a2c, 4); bk(-3.6, -15.6, 6.6, 1.1, 3.4, 0x6f8f4a, 3, 1.3); bk(4.4, -15.6, 6.8, 1.1, 3.4, 0x8f4a74, 5, 1.3);
    const cy = (o, x, z, r, h, ry = 0) => { k.add(o, x, 0, z, ry); k.cyl(x, z, r, 0, h); };
    cy(P.spool(0.95, 2.1, 0xe9b13c), -6.6, -4.2, 0.95, 2.4); cy(P.spool(0.8, 1.5, 0x46a39a), -5.1, -3.2, 0.8, 1.7); cy(P.spool(0.75, 1.6, 0xd8566a), -6.4, -2.2, 0.75, 1.8); cy(P.mug(1.7, 3.6, 0x3f8f96), 6.4, -11.2, 1.75, 3.6, -0.6);
    for (let i = 0; i < 4; i++) k.add(i % 2 ? P.pencil(8.5, 0.24, [0xe2a62c, 0x3f7fb0][i >> 1]) : P.brush(9, [0xc9403f, 0x4a9a6a][i >> 1], [0x7a4a2a, 0xe8d0a0][i >> 1]), 6.4 + Math.cos(i * 1.6) * 0.8, 0.5, -11.2 + Math.sin(i * 1.6) * 0.8, 0, Math.sin(i * 1.6) * 0.16, -Math.cos(i * 1.6) * 0.16);
    cy(P.jar(1.3, 3, 0xe58aa0), -6.6, -20.4, 1.3, 3.3); cy(P.tin(1.5, 2.6, 0xe2694a), 6.4, -20.6, 1.5, 2.6); cy(P.tape(1.5), 5.6, -0.4, 1.4, 3, -0.5);
    const pc = k.add(P.pencil(9.5, 0.34, 0xe2a62c), -7.6, 0.34, -6.2); pc.rotation.set(0, 0.06, -Math.PI / 2); k.box(-7.6, 1.6, 0, 0.62, -6.75, -6.1);
    for (const [x, z, r, c] of [[1.2, 0.8, 0.5, 0x46a39a], [-2.6, 1.2, 0.62, 0xe9b13c], [6.8, -5, 0.55, 0xd8566a], [2.2, -10, 0.6, 0xf1dfc4], [0.4, -20, 0.7, 0x5b86b5]]) k.add(P.button(r, c), x, 0.01, z, x);
    P.shavings(k, -7, 7, 1, -22, 0, 18); k.coin(0, 0.9, -4); k.coin(3.4, 1.9, -7.2); k.coin(-4.4, 2.1, -11); k.coin(4.4, 3.4, -15.6); k.coin(0.4, 0.9, -20); k.thimble(6.4, 4.6, -11.2);
    return { len: 24, hint: () => (k.w.time < 9 ? 'move' : '') };
  },

  // Skákanie po plošinách
  course(k, { n = 8, kinds = ['still', 'bob'], rise = 0.5 }) {
    k.floor(-6, 6, 0, -6); k.deco(-6, 6, -1, -5, 0, 2); const pads = [], T = 5.3; let y = 0;
    for (let i = 0; i < n; i++) { const kind = i === (n >> 1) ? 'still' : kinds[i % kinds.length], x = [0, 2.2, -1.8, 1.4, -2.4, 0.6][i % 6], z = -8.2 - i * T, r = kind === 'fall' ? 1.35 : 1.6; y += i % 3 === 2 ? -rise * 0.5 : rise; const o = k.dyn(k.th.pad(r, i), x, y, z); pads.push({ kind, x, y, z, r, o, c: k.cyl(x, z, r, y - 0.6, y), ph: i * 1.3, f: 0, sag: 0 }); if (i % 2) k.coin(x, y + 1, z); if (i === (n >> 1)) { k.cp(x, y, z, { hop: 1 }); const q = x > 0 ? -1 : 1, a = k.add(k.th.pad(1.2, i + 1), x + q * 5.2, y + 0.5, z - 1); k.cyl(x + q * 5.2, z - 1, 1.2, y - 0.1, y + 0.5); k.thimble(x + q * 5.2, y + 1.5, z - 1); } }
    const len = 8.2 + (n - 1) * T + 2.4 + 7, dy = Math.round((y + 0.2) * 10) / 10; k.floor(-6, 6, -(len - 7), -len, dy); k.deco(-6, 6, -(len - 5), -len + 1, dy, 1); k.cp(0, dy, -(len - 4));
    return { len, dy, low: -1, tick(dt) { const t = k.w.clock; for (const p of pads) { let x = p.x, h = p.y; if (p.kind === 'bob') h += Math.sin(t * 1.1 + p.ph) * 0.55; if (p.kind === 'slide') x += Math.sin(t * 0.9 + p.ph) * 1.9; if (p.kind === 'fall') { const on = Object.values(k.w.chars).some((c) => c.b.ground === p.c && c.b.grounded); if (on || p.f > 0) p.f += dt; if (p.f > 0.75) h -= Math.min(14, (p.f - 0.75) ** 2 * 14); if (p.f > 3.4) p.f = 0; } k.move(p.c, x, h, p.z); } },
      view(dt, s, t) { for (const p of pads) { const on = Object.values(k.w.chars).some((c) => c.b.ground === p.c); p.sag += ((on ? 1 : 0) - p.sag) * Math.min(1, dt * 9); p.o.position.set(p.c.x + (p.f > 0 && p.f < 0.75 ? Math.sin(t * 50) * 0.05 : 0), p.c.y1 - k.y - p.sag * 0.05, p.z); p.o.rotation.z = p.sag * 0.02; } }, pads,
      hint: () => (kinds.includes('fall') ? 'Niektoré plošiny pod vami spadnú, nestojte na nich dlho' : '') };
  },

  // Priepasť s hojdaním: strelec pripraví úchyty, druhý sa zhojdne a spustí most
  swing(k, { n = 3 }) {
    const gap = 3.5 + 4.85 * (n - 1) + 2.8, za = -8, zb = za - gap, len = 8 + gap + 9; k.floor(-7, 7, 0, za); k.floor(-7, 7, zb, -len); k.deco(-7, 7, -1, za + 2, 0, 2); k.deco(-7, 5, zb - 5, -len + 1, 0, 1); k.cp(0, 0, -2.4); k.cp(0, 0, zb - 2.5);
    k.add(mesh(rbox(0.7, 14, gap + 5, 0.1, 0.28), k.th.board()), -5.8, 4.6, (za + zb) / 2); for (const y of [-2.4, 11.6]) k.add(mesh(rbox(1.2, 0.9, gap + 6, 0.25), M.varnish(0x9a5f34)), -5.7, y, (za + zb) / 2); for (const z of [za + 2.6, zb - 2.6]) k.add(mesh(rbox(1.2, 14.8, 0.9, 0.25), M.varnish(0x9a5f34)), -5.7, 4.6, z);
    const an = []; for (let i = 0; i < n; i++) { const z = za - 3.5 - i * 4.85; k.shoot('n' + i, -5.2, 7.2, z, (p, s) => !s.n[i] && k.lp(p).z > za - 1, { disc: 0.95, ry: Math.PI / 2, px: -5.38, range: 36 }); const o = k.dyn(k.th.anchor(), -3.7, 7.2, z); an.push(o); k.target({ id: 's' + i, kind: 'swing', who: k.ho, pos: V(-2.4, 7.2, z), range: 9.6, ok: (p, s) => !!s.n[i] }); k.coin(-2.4, 2.6, z - 2.4); }
    k.thimble(-4.6, 1, za + 1); const br = bridge(k, za, zb);
    return { len, s: { n: Array(n).fill(0), br: 0 }, smooth: { br: 14 }, za, zb, camMin: -4.9, use(id, w, s) { if (id[0] === 'n') s.n[+id.slice(1)] = 1; }, host: br.host, tick(dt, s) { br.tick(s); }, view(dt, s) { br.view(s); an.forEach((o, i) => { const q = s.n[i] ? 1 : 0; o.visible = !!q || o.scale.x > 0.02; o.scale.setScalar(o.scale.x + (q - o.scale.x) * Math.min(1, dt * 14)); }); }, solve(s) { s.n.fill(1); s.br = 1; },
      hint: (w, s, z) => (w === k.ho ? (z < zb ? (s.br ? '' : `Podrž zlaté oko a spusti most pre ${GEN[k.sh]}`) : s.n[0] ? 'Podrž úchyt, rozhojdaj sa, pusti a chyť ďalší' : `${NAME[k.sh]} ti pripraví úchyty`) : s.n.some((q) => !q) ? `Zasiahni terče na stene, ${NAME[k.ho]} sa na nich zhojdne` : s.br ? '' : `${NAME[k.ho]} ti z druhej strany spustí most`) };
  },

  // Zásuvky: jeden drží, druhý ich zaistí. Vznikne schodisko
  climb(k) {
    const H = 9.4; k.floor(-8.4, 8.4, 0, -15); k.deco(-8.4, 8.4, -2, -6, 0, 2); const [body, cream, hot] = k.th.cab.map((c, i) => M.paint(c, [0.4, 0.5, 0.4][i])), brass = M.metal(0xe8bd55, 0.28);
    k.add(mesh(rbox(15, 1, 7.2, 0.35), body), 0, H - 0.45, -17.2); k.add(mesh(rbox(14.6, 8.7, 5.4, 0.2), body), 0, 4.35, -17.6); for (const s of [-1, 1]) k.add(mesh(rbox(0.5, 8.4, 6, 0.2), body), s * 7.1, 4.2, -17); k.box(-7.5, 7.5, 0, H, -20.8, -14); k.cp(0, 0, -3); k.cp(0, H, -17.5);
    const ds = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = (c - 1) * 4.6, y = 0.35 + r * 2.35, mv = r === c, f = grp(mesh(rbox(4.35, 2.1, 0.34, 0.15), cream, 0, 1.05, 0), mesh(rbox(3.7, 1.5, 0.12, 0.06), mv ? hot : M.paint(0xead4b0, 0.4), 0, 1.05, 0.16));
      if (!mv) { const q = mesh(lathe(curve([[0.12, 0], [0.13, 0.15], [0.32, 0.3], [0.26, 0.48], [0, 0.54]], 20), 24), brass, 0, 1.05, 0.2); q.rotation.x = Math.PI / 2; f.add(q); k.add(f, x, y, -14.75); continue; }
      const d = k.dyn(new THREE.Group(), x, y, -14.7); d.add(f); d.add(mesh(rbox(4.1, 0.2, 3.6, 0.06), M.wood(), 0, 0.12, -1.9)); for (const s of [-1, 1]) d.add(mesh(rbox(0.2, 1.8, 3.6, 0.06), M.wood(), s * 1.95, 1, -1.9)); [[0xe58aa0, 0xf1dfc4, 0x46a39a], [0x5b86b5, 0xe9b13c, 0xf1dfc4], [0xd8566a, 0x8fb25c, 0xe9b13c]][r].forEach((q, i) => d.add(mesh(rbox(3.6, 0.62, 3.3, 0.28), M.fabric(q), 0, 0.5 + i * 0.6, -1.9)));
      const pin = P.nail(1.7); pin.position.set(-1.35, 2.75, -0.25); pin.visible = false; d.add(pin);
      const ht = k.hold('h' + r, x, y + 1.05, -14, (p, s) => !s.l[r] && k.lp(p).y < y + 4, { parent: d, px: 0, py: 1.05, pz: 0.62, prog: (s) => s.e[r] }); ht.fix = 1;
      const nt = k.shoot('n' + r, x - 1.35, y + 2.5, -14.9, (p, s) => !s.l[r] && s.e[r] > 0.85, { disc: 0.42, parent: d, px: -1.35, py: 2.62, pz: -0.25, range: 21 }); nt.disc.rotation.x = -0.6;
      ds.push({ d, pin, ht, nt, x, y, c: k.box(x - 2.15, x + 2.15, y, y + 2.1, -17, -14.5) }); k.coin(x, y + 3.2, -12.6); }
    k.thimble(-7.6, 1, -13.4);
    return { len: 20.8, dy: H, s: { e: [0, 0, 0], l: [0, 0, 0] }, smooth: { e: 14 }, use(id, w, s) { const r = +id[1]; if (id[0] === 'n' && s.e[r] > 0.6) { s.l[r] = 1; s.e[r] = 1; k.emit('good'); } }, host(dt, s) { for (let r = 0; r < 3; r++) if (!s.l[r]) { const h = k.held('h' + r); s.e[r] = near(s.e[r], h ? 1 : 0, dt * (h ? 1.8 : 0.9)); } }, tick(dt, s) { ds.forEach((d, r) => { const z = k.z - 14.5 + 3.1 * s.e[r]; d.c.dz = z - d.c.z1; d.c.z1 = z; k.setPos(d.nt, d.x - 1.35, d.y + 2.6, -14.95 + 3.1 * s.e[r]); k.setPos(d.ht, d.x, d.y + 1.05, -14.08 + 3.1 * s.e[r]); }); }, view(dt, s) { ds.forEach((d, r) => { d.d.position.z = -14.7 + 3.1 * s.e[r]; d.pin.visible = !!s.l[r]; d.nt.disc.visible = !s.l[r]; d.ht.obj.visible = !s.l[r]; }); }, solve(s) { s.e.fill(1); s.l.fill(1); },
      hint: (w, s, z, y) => (y > 8 ? '' : s.l.every(Boolean) ? 'Vylezte po zásuvkách hore' : w === k.ho ? `Podrž oko zásuvky, kým ju ${NAME[k.sh]} nezaistí` : `Keď ${NAME[k.ho]} vytiahne zásuvku, zasiahni terč`) };
  },

  // Dve cesty: každý ide svojou a pomáha druhému. w závažie, l výťah, f vrtuľa, b zátaras
  lanes(k, { obs = ['w', 'f', 'l', 'f'] }) {
    const X = { d: -3.8, g: 3.8 }, xs = X[k.sh], xh = X[k.ho], sg = xs < 0 ? -1 : 1, inS = (p) => p.x * sg > 0.25, inH = (p) => p.x * sg < -0.25; let z = -5; const L = { w: 9, f: 9, l: 16, b: 8 }, list = [], gaps = []; const s = { v: [], op: 0, dr: 0, bt: [0, 0] };
    k.cp(0, 0, -1.6);
    for (const [i, t] of obs.entries()) { const c = z - L[t] / 2 - (t === 'f' ? 1.5 : 0), o = { t, z: c, i }; list.push(o); s.v.push(t === 'b' ? 3 : 0); if (t === 'l') gaps.push([c + 5, c - 5]); z -= L[t]; }
    const end = z - 9, len = -end + 3; k.floor(Math.min(0, xh * 2), Math.max(0, xh * 2), 0, -len); let a = 0; for (const [p, q] of gaps) { k.floor(Math.min(0, xs * 2), Math.max(0, xs * 2), a, p); a = q; } k.floor(Math.min(0, xs * 2), Math.max(0, xs * 2), a, -len);
    for (const w of ['d', 'g']) { const x = X[w], m = M.fabric(colr(w)), g = new THREE.Group(); g.add(mesh(new THREE.TorusGeometry(3.1, 0.24, 12, 34, Math.PI), M.varnish(0x9a5f34), 0, 1.6, 0)); for (const q of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.8, 16), M.varnish(0x9a5f34), q * 3.1, 0.8, 0)); for (let i = 1; i < 8; i++) { const b = (i + 0.5) / 9 * Math.PI, Y = 1.6 + Math.sin(b) * 2.8; if (Y > 3) g.add(mesh(new THREE.CapsuleGeometry(0.33, (Y - 2.7) * 0.6, 5, 12), m, Math.cos(b) * 2.8, Y - (Y - 2.7) * 0.4, 0)); }
      const e = w === 'g' ? P.button(0.8, RED) : grp(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 32), M.paint(BLUE, 1))); if (w === 'd') { const n = P.nail(1.5); n.rotation.x = Math.PI / 2; n.position.y = 0.3; n.rotation.z = 0.6; n.rotation.x = -Math.PI / 2 + 0.0; e.add(n); } e.rotation.x = Math.PI / 2; e.position.set(0, 4.75, 0.2); g.add(e); k.add(g, x, 0, -4); k.box(x < 0 ? -10 : -0.2, x < 0 ? 0.2 : 10, -4, 9, -4.2, -3.8, { only: w === 'd' ? 'g' : 'd', wall: true }); }
    const fl = -end - 5; for (let i = 0; i < fl / 1.55; i++) k.add(k.th.fence(i), 0, -0.2, -5.2 - i * 1.55, i); k.box(-0.22, 0.22, -6, 12, end + 0.5, -4, { wall: true });
    for (const o of list) { const { t, i, z } = o, L0 = Math.min(0, xs * 3), L1 = Math.max(0, xs * 3), H0 = Math.min(0, xh * 3), H1 = Math.max(0, xh * 3), ok = (p) => Math.abs(k.lp(p).z - z) < 13 && k.lp(p).z < -4.2;
      if (t === 'w') { o.g = k.dyn(k.th.weight(), xs, 0, z); o.c = k.box(L0, L1, 0, 9, z - 1.3, z + 1.1, { wall: true }); for (const q of [-2.8, 2.8]) k.add(P.spool(0.8, 3.4, q < 0 ? 0x5b86b5 : 0xe9b13c), xs + q, 0, z); k.box(xs - 3.8, xs - 2, 0, 9, z - 0.8, z + 0.8, { wall: true }); k.box(xs + 2, xs + 3.8, 0, 9, z - 0.8, z + 0.8, { wall: true }); o.gear = pulley(k, -sg * 1.1, z, 'h' + i, (p) => inH(p) && ok(p), (s) => s.v[i]); k.coin(xs, 0.9, z - 3.6); }
      if (t === 'l') { o.g = k.dyn(k.th.lift(2.1), xs, -5, z); o.c = k.cyl(xs, z, 2.1, -5.5, -5); o.gear = pulley(k, -sg * 1.1, z, 'h' + i, (p) => inH(p) && ok(p), (s) => s.v[i]); k.coin(xs, 2.4, z); k.coin(xh, 0.9, z); }
      if (t === 'f') { const g = k.dyn(new THREE.Group(), xh, 3.3, z), rot = new THREE.Group(); g.add(rot); k.add(mesh(new THREE.TorusGeometry(3.35, 0.17, 12, 48), M.metal(0xcfd4da, 0.3)), xh, 3.3, z);
        for (let q = 0; q < 4; q++) { const h = new THREE.Shape(); h.moveTo(-0.3, 0.3); h.bezierCurveTo(-1, 1.4, -0.95, 3, 0, 3.1); h.bezierCurveTo(0.95, 3, 0.8, 1.4, 0.3, 0.3); h.closePath(); const b = mesh(extr(h, 0.08, 0.07, 2), M.paint(k.th.fan[q % 2], 1)); b.rotation.set(0, 0.28, q * Math.PI / 2, 'ZYX'); rot.add(b); } const hub = mesh(new THREE.SphereGeometry(0.55, 22, 14), M.metal(0xe8bd55, 0.25)); hub.scale.z = 0.75; rot.add(hub); compact(g, [rot]); Object.assign(o, { rot, a: 0, sp: 5 }); k.shoot('f' + i, xh, 3.3, z + 0.5, (p, s) => inS(p) && s.v[i] <= 0 && Math.abs(k.lp(p).z - z) < 14 && k.lp(p).z < -4.2, { disc: 0 }); k.coin(xh, 0.9, z - 3); }
      if (t === 'b') { o.g = k.dyn(k.th.barrier(), xh, 0, z); o.c = k.box(H0, H1, 0, 9, z - 1, z + 1, { wall: true }); k.shoot('b' + i, xh, 1.8, z + 0.9, (p, s) => inS(p) && s.v[i] > 0 && Math.abs(k.lp(p).z - z) < 14 && k.lp(p).z < -4.2, { disc: 0 }); k.coin(xh, 0.9, z - 2.6); } }
    const pl = [plate(k, -3.8, end + 2.8, BLUE), plate(k, 3.8, end + 2.8, RED)], door = heartDoor(k, end); k.thimble(xh * 1.85, 1, list.at(-1).z + 4.4); k.deco(-7.6, 7.6, end + 7, end + 6, 0, 0);
    for (const w of ['d', 'g']) { for (const o of list) k.cp(X[w], 0, o.z + (o.t === 'l' ? 6.4 : 3.6), { who: w }); k.cp(X[w], 0, end + 5, { who: w }); }
    return { len, s, smooth: { v: 14, dr: 14 }, list, X, end,
      use(id, w, s) { const i = +id.slice(1); if (id[0] === 'f') s.v[i] = 6 * easy(k); if (id[0] === 'b' && s.v[i] > 0) { s.v[i]--; k.emit('hit', 0.2, xh, 1.6, list[i].z, k.th.barC, 12); } },
      host(dt, s) { for (const { t, i, z } of list) { const h = k.held('h' + i); if (t === 'w') { s.v[i] = near(s.v[i], h ? 1 : 0, dt * (h ? 1.1 : 1.6)); const c = k.w.chars[k.sh].b.p; if (!h && s.v[i] >= 0.55 && s.v[i] < 0.75 && Math.abs(k.lp(c).z - z) < 1.9 && inS(c)) s.v[i] = Math.max(s.v[i], 0.7); } if (t === 'l') s.v[i] = near(s.v[i], h ? 1 : 0, dt * (h ? 0.8 : 0.35)); if (t === 'f') s.v[i] = Math.max(0, s.v[i] - dt); }
        ['d', 'g'].forEach((w, i) => { const on = k.near(k.w.chars[w], X[w], end + 2.8, 1.5) ? 1 : 0; if (on && !s.bt[i]) k.emit('nail'); s.bt[i] = on; }); if (s.bt[0] && s.bt[1] && !s.op) { s.op = 1; k.emit('good', 0.3); } door.host(dt, s); },
      tick(dt, s) { for (const o of list) { const v = s.v[o.i]; if (o.t === 'w') o.c.on = v < 0.55; if (o.t === 'l') k.move(o.c, xs, -5.4 * (1 - v), o.z); if (o.t === 'b') o.c.on = v > 0; if (o.t === 'f') { if (v > 0) { const q = Math.PI / 2, tg = Math.round((o.a - q / 2) / q) * q + q / 2; o.sp = 0; o.a += (tg - o.a) * Math.min(1, dt * 14); } else { o.sp += (5.2 - o.sp) * Math.min(1, dt * 1.6); o.a += o.sp * dt; } } } door.tick(s); },
      view(dt, s, t) { for (const o of list) { const v = s.v[o.i]; if (o.t === 'w') o.g.position.y = v * 5.2; if (o.t === 'l') o.g.position.y = o.c.y1 - k.y; if (o.gear) o.gear.rotation.z = v * 5; if (o.t === 'f') o.rot.rotation.z = o.a; if (o.t === 'b') { const q = v > 0 ? 0.55 + v * 0.15 : 0; o.g.scale.setScalar(o.g.scale.x + (q - o.g.scale.x) * Math.min(1, dt * 12)); o.g.visible = o.g.scale.x > 0.02; } } pl[0](s.bt[0], dt, t); pl[1](s.bt[1], dt, t); door.view(s); },
      hazard(c) { const p = k.lp(c.b.p); if (c.who !== k.ho || !inH(p)) return; for (const o of list) if (o.t === 'f' && Math.abs(p.z - o.z) < 0.75 && this.s.v[o.i] <= 0) return [p.x, k.z + p.z + (k.lp(c.b.q).z > o.z ? -1 : 1)]; },
      solve(s) { s.op = s.dr = 1; list.forEach((o) => { s.v[o.i] = o.t === 'b' ? 0 : 1; }); },
      hint: (w, s, z) => (z > -4 ? (w === 'd' ? 'Tvoja je ľavá, modrá brána' : 'Tvoja je pravá, červená brána') : s.op ? '' : z < end + 6 ? 'Postavte sa naraz každý na svoje tlačidlo' : w === k.ho ? `Podrž oko a pomôž ${k.sh === 'd' ? 'Drevkovi' : 'Gombičke'} prejsť` : `Zastav vrtuľu alebo rozbi zátaras, aby ${NAME[k.ho]} mohol${k.ho === 'g' ? 'a' : ''} ísť`) };
  },

  // Dočasné plošiny: strelec ich oživuje, druhý po nich prejde a podrží mu ich
  timed(k, { n = 4 }) {
    const za = -9, T = 5, zb = za - n * T - 1.2, len = -zb + 9; k.floor(-6, 6, 0, za); k.floor(-6, 6, zb, -len); k.deco(-6, 6, -1, -6, 0, 2); k.cp(0, 0, -2.4); k.cp(0, 0, zb - 2.5); const ps = [];
    for (let i = 0; i < n; i++) { const x = i % 2 ? 2 : -2, z = za - 3.1 - i * T, o = k.dyn(k.th.timed(1.75), x, 0, z); ps.push({ x, z, o, k: 0, c: k.cyl(x, z, 1.75, -0.6, 0, { on: false }) }); k.shoot('p' + i, x, 1.2, z, (p, s) => s.t[i] < 5 && !s.v && k.lp(p).z > za - 1, { disc: 0.55, px: x + (x > 0 ? 2.5 : -2.5), py: 1.2, range: 46 }); k.coin(x, 1, z); }
    k.targets.forEach((t, i) => { t.pos.x = ps[i].x + (ps[i].x > 0 ? 2.5 : -2.5); }); k.post(4.6, zb - 3.5, 3.2); k.hold('v', 4.6, 2.6, zb - 3.5, (p) => k.lp(p).z < zb + 0.5, { range: 14 }); k.thimble(-5, 1, zb - 7.8);
    return { len, s: { t: Array(n).fill(0), v: 0, dn: 0 }, za, zb, ps, use(id, w, s) { s.t[+id.slice(1)] = 12 * easy(k); }, host(dt, s) { s.v = s.dn || k.held('v') ? 1 : 0; if (['d', 'g'].every((w) => k.lp(k.w.chars[w].b.p).z < zb - 0.5 && !k.w.chars[w].dead)) s.dn = 1; s.t.forEach((t, i) => { s.t[i] = Math.max(0, t - dt); }); },
      tick(dt, s) { ps.forEach((p, i) => { p.k = near(p.k, s.v || s.t[i] > 0 ? 1 : 0, dt * (s.t[i] > 0 || s.v ? 3.5 : 2)); p.c.on = p.k > 0.55; }); }, view(dt, s, t) { ps.forEach((p, i) => { const w = s.t[i] > 0 && s.t[i] < 2 && !s.v ? Math.sin(t * 24) * 0.05 : 0; p.o.visible = p.k > 0.02; p.o.scale.set(p.k + w, 0.2 + p.k * 0.8, p.k + w); }); }, solve(s) { s.v = s.dn = 1; },
      hint: (w, s, z) => (s.dn ? '' : w === k.sh ? (z > za - 1 ? k.th.timedHint : '') : z < zb ? `Podrž zlaté oko, aby mohol${k.sh === 'g' ? 'a' : ''} prejsť aj ${NAME[k.sh]}` : `${NAME[k.sh]} ti pripraví plošiny, vydržia len chvíľu`) };
  },

  // Vietor: strelec roztočí mlynčeky, druhý sa vznesie na dáždniku a spustí most
  wind(k, { n = 3 }) {
    const za = -9, zb = za - 6.6 * n - 4, len = -zb + 9; k.floor(-7, 7, 0, za); k.floor(-7, 7, zb, -len); k.deco(-7, 5, -1, -6, 0, 2); k.cp(0, 0, -2.4); k.cp(0, 0, zb - 2.5); const ms = [];
    for (let i = 0; i < n; i++) { const z = za - 4 - i * 6.6, g = k.dyn(new THREE.Group(), -2.4, -4.5, z), r = new THREE.Group(); g.add(r); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.45, 9, 14), M.varnish(0x9a5f34), 0, -4.6, 0)); for (let q = 0; q < 6; q++) { const b = mesh(new THREE.SphereGeometry(1, 14, 8), M.paint(k.th.fan[q % 2], 0.6)); b.scale.set(0.45, 0.07, 1.1); b.position.set(Math.sin(q * 1.047) * 1.2, 0, Math.cos(q * 1.047) * 1.2); b.rotation.set(0, q * 1.047, 0.35); r.add(b); } compact(g, [r]); ms.push({ z, r, sp: 0 }); k.shoot('m' + i, -5.6, 1.8, z, (p, s) => s.t[i] < 3 && !s.br, { disc: 0.7, ry: 0.5, range: 36 }); k.add(mesh(new THREE.CylinderGeometry(0.14, 0.2, 12, 12), M.varnish(0x9a5f34)), -5.6, -4.9, z - 0.3); k.coin(-2.4, 3 + (i % 2), z); k.coin(-2.4, 5, z - 3.2); }
    k.thimble(5.8, 1, zb - 1.4); const br = bridge(k, za, zb), up = new Float32Array(n);
    return { len, s: { t: Array(n).fill(0), br: 0 }, smooth: { br: 14 }, za, zb, ms, glide: 1, use(id, w, s) { s.t[+id.slice(1)] = 13 * easy(k); }, host(dt, s) { s.t.forEach((t, i) => { s.t[i] = Math.max(0, t - dt); }); br.host(dt, s); }, tick(dt, s) { ms.forEach((m, i) => { up[i] = near(up[i], s.t[i] > 0 ? 1 : 0, dt * 2); }); br.tick(s); }, view(dt, s, t) { br.view(s); ms.forEach((m, i) => { m.r.rotation.y += dt * (0.4 + up[i] * 16); if (up[i] > 0.5 && Math.random() < dt * 14) k.w.emitLocal?.('wind', V(-2.4 + (Math.random() - 0.5) * 3, k.y - 3.5, k.z + m.z + (Math.random() - 0.5) * 3)); }); }, up(p) { const q = k.lp(p); for (let i = 0; i < n; i++) if (up[i] > 0.4 && Math.hypot(q.x + 2.4, q.z - ms[i].z) < 3.1 && q.y < 5) return 1; return 0; }, solve(s) { s.br = 1; },
      hint: (w, s, z) => (s.br ? '' : w === k.sh ? 'Zasiahni terče a roztoč vrtuľky, budú fúkať nahor' : z < zb ? `Podrž zlaté oko a spusti most pre ${GEN[k.sh]}` : 'Vyskoč a vo vzduchu drž tlačidlo schopnosti. Vietor ťa nadnesie') };
  },

  // Spoločná jazda. s zátaras na zostrelenie, h brána na podržanie, j prekážka na preskočenie
  ride(k, { ev = ['s', 'j', 'h', 's', 'j', 'h'], gap = 15 }) {
    const c0 = -8, D = 8 + ev.length * gap, len = -c0 + D + 3.5 + 8, ze = c0 - D - 3.5; k.floor(-6, 6, 0, -4.4); k.floor(-6, 6, ze, -len); k.deco(-6, 6, -1, -3, 0, 1); const s = { go: 0, d: 0, v: 0, ob: ev.map((t) => (t === 's' ? 2 : 0)) };
    const start = () => (s0().go ? { x: 0, y: k.y + 0.1, z: k.z + c0 - s0().d } : { x: 0, y: k.y, z: k.z - 2 }); let S; const s0 = () => S || s; k.cp(0, 0, -2, { pos: start }); k.cp(0, 0, ze - 2.5);
    const raft = k.dyn(k.th.raft(3.4), 0, 0, c0), col = k.cyl(0, c0, 3.4, -0.7, 0), list = [];
    ev.forEach((t, i) => { const z = c0 - 8 - i * gap - 4, o = { t, z, i }; list.push(o); if (t === 's') { o.g = k.dyn(k.th.barrier(), 0, 0, z); k.shoot('s' + i, 0, 1.6, z + 0.8, (p, s) => s.ob[i] > 0 && s.go && k.lp(p).z - z < 21, { disc: 0, range: 24 }); } if (t === 'h') { for (const q of [-1, 1]) k.add(mesh(new THREE.CylinderGeometry(0.4, 0.55, 20, 16), M.varnish(0x9a5f34)), q * 5.4, -3, z); k.add(mesh(rbox(11.4, 0.8, 0.8, 0.3), M.varnish(0x9a5f34)), 0, 6.6, z); o.g = k.dyn(k.th.shutter(), 0, 0, z); k.hold('h' + i, 0, 5.2, z + 0.7, (p, s) => s.go && k.lp(p).z - z < 21 && k.lp(p).z > z, { range: 24, prog: (s) => s.ob[i] }); } if (t === 'j') { o.g = k.add(k.th.bar(), 0, 0.45, z); } k.coin((i % 3 - 1) * 2, 1, z + 5.5); });
    k.thimble(0, 3.4, list[1].z - 7); k.w.theme.track?.(k, c0, ze);
    return { len, s, smooth: { d: 12, ob: 14 }, c0, ze, D, list, use(id, w, s) { const i = +id.slice(1); if (s.ob[i] > 0) { s.ob[i]--; k.emit('hit', 0.25, 0, 1.5, list[i].z, k.th.barC, 14); } },
      host(dt, s) { const ab = ['d', 'g'].map((w) => k.w.chars[w]), on = ab.every((c) => k.near(c, 0, c0 - s.d, 3.8)); if (!s.go && on) { s.w = (s.w || 0) + dt; if (s.w > 0.7) { s.go = 1; k.emit('good'); } } let mx = D; for (const { t, z, i } of list) { if (t === 'h') s.ob[i] = c0 - s.d < z - 4 ? 0 : near(s.ob[i], k.held('h' + i) ? 1 : 0, dt * (k.held('h' + i) ? 1.2 : 1.1)); const at = c0 - z - 4.6; if (s.d <= at + 0.3 && ((t === 's' && s.ob[i] > 0) || (t === 'h' && s.ob[i] < 0.75))) mx = Math.min(mx, at); if (t === 'h' && s.d > at + 0.3 && c0 - s.d > z - 4) s.ob[i] = Math.max(s.ob[i], 0.9); } if (s.go) { const v = Math.min(4.8, Math.max(0, (mx - s.d) * 2.2)); s.v = near(s.v, v, dt * 6); if (s.v > (mx - s.d) / dt) s.v = 0; s.d = Math.min(mx, s.d + s.v * dt); } },
      tick(dt, q) { S = q; k.move(col, 0, 0, c0 - q.d); }, view(dt, q, t) { raft.position.set(0, Math.sin(t * 1.7) * 0.05, c0 - q.d); raft.rotation.z = Math.sin(t * 1.3) * 0.02; list.forEach((o) => { if (o.t === 's') { const z = q.ob[o.i] > 0 ? 0.65 + q.ob[o.i] * 0.17 : 0; o.g.scale.setScalar(o.g.scale.x + (z - o.g.scale.x) * Math.min(1, dt * 12)); o.g.visible = o.g.scale.x > 0.02; } if (o.t === 'h') o.g.position.y = q.ob[o.i] * 5.6; }); },
      hazard(c) { const p = k.lp(c.b.p); for (const o of list) if (o.t === 'j' && Math.abs(p.z - o.z) < 0.5 && p.y < 0.75 && p.y > -1) return [p.x, k.z + p.z + (-1), 2.5]; }, solve(s) { s.go = 1; s.d = D; s.ob = s.ob.map(() => 0); }, raftCol: col,
      hint: (w, s, z) => (!s.go ? 'Nastúpte obaja' : s.d > D - 1 ? '' : list.some((o) => o.t === 'j' && Math.abs(c0 - s.d - o.z - 5) < 5) ? 'Preskočte prekážku!' : w === k.sh ? 'Zostreľuj zátarasy' : 'Podrž oko na bráne, kým neprejdete') };
  },

  // Schody z výťahov: kto stojí na tlačidle, dvíha druhého
  tower(k, { n = 3 }) {
    const H = 4.2, A = 7, G = 4.8, lifts = [], pls = []; k.cp(0, 0, -2);
    for (let i = 0; i <= n; i++) { const a = -i * (A + G), y = i * H; k.floor(-6.6, 6.6, a, a - A, y, i ? 2.4 : 1.2); if (i) { k.cp(0, y, a - 2.6); k.box(-6.6, 6.6, y - 6, y - 2.4, a - A, a); k.th.fill?.(k, -6.2, 6.2, a - 0.3, a - A + 0.3, y - 2.4); } if (i < n) { for (const q of [-1, 1]) { const z = a - A - G / 2, x = q * 3.6; lifts.push({ i, q, x, y, z, o: k.dyn(k.th.lift(2.05), x, y, z), c: k.cyl(x, z, 2.05, y - 0.5, y) }); } pls.push({ i, x: -3.6, y, z: a - 4.4, up: 1, f: plate(k, -3.6, a - 4.4, 0xe9a92c, y) }); pls.push({ i, x: 3.6, y: y + H, z: a - A - G - 2.6, up: 0, f: plate(k, 3.6, a - A - G - 2.6, 0xe9a92c, y + H) }); k.coin(3.6, y + 2.6, a - A - G / 2); k.coin(-3.6, y + H + 0.9, a - A - G - 1); } }
    const len = (n + 1) * A + n * G; k.thimble(-6, n * H + 1, -len + 1); k.deco(-6.6, 6.6, -1, -2.5, 0, 1);
    return { len, dy: n * H, s: { v: Array(n * 2).fill(0), on: Array(n * 2).fill(0) }, smooth: { v: 14 }, H, A, G, n, host(dt, s) { pls.forEach((p, j) => { const on = ['d', 'g'].some((w) => k.near(k.w.chars[w], p.x, p.z, 1.4, p.y)) ? 1 : 0; if (on && !s.on[j]) k.emit('nail'); s.on[j] = on; const li = p.i * 2 + p.up; s.v[li] = near(s.v[li], on ? 1 : 0, dt * (on ? 0.6 : 0.3)); }); }, tick(dt, s) { lifts.forEach((l, j) => k.move(l.c, l.x, l.y + s.v[j] * H, l.z)); }, view(dt, s, t) { lifts.forEach((l) => { l.o.position.y = l.c.y1 - k.y; }); pls.forEach((p, j) => p.f(s.on[j], dt, t)); },
      hint: () => 'Jeden stojí na žltom tlačidle, druhý sa vezie hore. Potom sa vymeňte' };
  },

  // Tajný kód: jeden vidí poradie, druhý strieľa. Musíte sa rozprávať
  code(k, { rounds = 3 }) {
    const len = 26, zd = -23, syms = ['❤', '★', '●', '▲'], cs = ['#d8404a', '#f2b632', '#2f8fa8', '#5a9a62']; k.floor(-8, 8, 0, -len); k.deco(-8, 8, -2, -13, 0, 4); k.cp(0, 0, -3); const tex = (i, bg = '#fff3dd') => canvasTex(128, 128, (c) => { c.fillStyle = bg; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); if (i >= 0) { c.fillStyle = cs[i]; c.translate(64, 64); c.beginPath(); if (i === 0) { c.moveTo(0, 38); c.bezierCurveTo(-60, -4, -34, -48, 0, -18); c.bezierCurveTo(34, -48, 60, -4, 0, 38); } if (i === 1) for (let j = 0; j < 10; j++) { const a = j * 0.628 - 1.571, r = j % 2 ? 18 : 44; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } if (i === 2) c.arc(0, 0, 36, 0, 7); if (i === 3) { c.moveTo(0, -40); c.lineTo(42, 34); c.lineTo(-42, 34); } c.closePath(); c.fill(); } else { c.fillStyle = '#b08a6a'; c.font = '800 84px "Baloo 2"'; c.textAlign = 'center'; c.fillText('?', 64, 94); } });
    const tx = [0, 1, 2, 3].map((i) => tex(i)), q = tex(-1); k.add(mesh(rbox(15.6, 5.2, 0.6, 0.25), M.varnish(0xb97848)), 0, 9.2, zd); for (const x of [-7.6, 7.6]) k.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 11.6, 16), M.varnish(0x9a5f34)), x, 5.8, zd);
    const ds = [0, 1, 2, 3].map((i) => { const x = -5.4 + i * 3.6, g = k.dyn(new THREE.Group(), x, 2.6, -18), b = mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.3, 36), M.varnish(0x9a5f34)); b.rotation.x = Math.PI / 2; g.add(b); const m = new THREE.MeshStandardMaterial({ map: tx[i], transparent: true, roughness: 0.6, emissive: 0xffffff, emissiveMap: tx[i], emissiveIntensity: 0.15 }); g.add(mesh(new THREE.CircleGeometry(1, 36), m, 0, 0, 0.17, false)); k.add(mesh(new THREE.CylinderGeometry(0.16, 0.24, 2, 12), M.varnish(0x9a5f34)), x, 0.8, -18.05); k.cyl(x, -18, 0.6, 0, 3); k.shoot('c' + i, x, 2.6, -17.8, (p, s) => !s.op && k.lp(p).z > -17.4, { disc: 0, range: 20, aim: 'x' }); return { g, m, f: 0 }; });
    const pan = Array.from({ length: 6 }, (_, i) => { const m = new THREE.MeshStandardMaterial({ map: q, transparent: true, emissive: 0xffffff, emissiveMap: q, emissiveIntensity: 0.35, roughness: 0.7 }); const o = k.dyn(mesh(new THREE.CircleGeometry(0.95, 32), m, 0, 0, 0, false), 0, 9.2, zd + 0.34); return { o, m }; });
    const door = heartDoor(k, zd, 7.35), seq = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 4)); k.thimble(7.2, 1, -14.5); for (let i = 0; i < 4; i++) k.coin(-5.4 + i * 3.6, 0.9, -12);
    return { len, s: { q: seq(3), i: 0, r: 0, bad: 0, op: 0, dr: 0 }, smooth: { dr: 14 }, rounds, use(id, w, s) { if (s.op) return; const j = +id[1]; if (s.q[s.i] === j) { s.i++; k.emit('coin'); if (s.i === s.q.length) { s.r++; s.i = 0; if (s.r >= rounds) { s.op = 1; k.emit('good', 0.3, 0, 8, zd, 0xffc845, 30); } else { s.q = seq(3 + s.r); k.emit('good'); } } } else { s.i = 0; s.bad = 1; k.emit('no'); } }, host(dt, s) { s.bad = Math.max(0, s.bad - dt * 1.4); door.host(dt, s); }, tick(dt, s) { door.tick(s); },
      view(dt, s, t) { door.view(s); const see = k.w.me() === k.ho || k.w.bots; pan.forEach((p, i) => { const on = i < s.q.length && !s.op; p.o.visible = on; if (!on) return; p.o.position.x = (i - (s.q.length - 1) / 2) * 2.3; const m = see || i < s.i ? tx[s.q[i]] : q; if (p.m.map !== m) { p.m.map = p.m.emissiveMap = m; } p.m.emissiveIntensity = i < s.i ? 1.1 : s.bad ? 0.05 : 0.35; p.o.scale.setScalar(i === s.i && see ? 1 + Math.sin(t * 5) * 0.06 : 0.92); }); }, solve(s) { s.op = s.dr = 1; },
      hint: (w, s) => (s.op ? '' : w === k.ho ? `Hore vidíš poradie znakov len ty. Povedz ho ${k.sh === 'd' ? 'Drevkovi' : 'Gombičke'}` : `Poradie znakov ti povie ${NAME[k.ho]}. Postav sa pred znak a zasiahni ho`) };
  },

  // Tma: v každej miestnosti nájdite dve tlačidlá
  dark(k, { rooms = 2 }) {
    const L = 17, len = rooms * L + 5, s = { on: [], dr: [], op: [] }, rs = []; k.floor(-8.2, 8.2, 0, -len); const wm = k.th.darkWall(); for (const q of [-1, 1]) { k.add(mesh(rbox(0.8, 5.4, len - 3, 0.3, 0.14, 'z'), wm), q * 8.2, 2.6, -(len - 3) / 2 - 3); k.box(q * 8.2 - 0.4, q * 8.2 + 0.4, 0, 12, -len, -3, { wall: true }); }
    for (let r = 0; r < rooms; r++) { const a = -3 - r * L, e = a - L, P2 = r % 2 ? [[-6, a - 5], [6, e + 3]] : [[6, a - 6], [-6, e + 3]]; k.cp(0, 0, a - 1.4); const fs = P2.map(([x, z], j) => plate(k, x, z, j ? RED : BLUE)); const d = k.dyn(mesh(rbox(5, 5, 0.7, 0.3, 0.14), M.varnish(0xb97848)), 0, 2.5, e), c = k.box(-2.6, 2.6, 0, 12, e - 0.4, e + 0.4, { wall: true }); for (const q of [-1, 1]) { k.add(mesh(rbox(5.4, 5.4, 0.7, 0.3, 0.14), wm), q * 5.3, 2.6, e); k.box(q * 5.3 - 2.8, q * 5.3 + 2.8, 0, 12, e - 0.4, e + 0.4, { wall: true }); }
      for (const [x, z] of [[-3.2, -4], [2.6, -4.6], [-0.3, -8.2], [4.4, -11], [-4.6, -9.4], [1.8, -12.8], [-2, -13]]) { const p = k.th.prop(k.w.rnd), X = x * (r % 2 ? -1 : 1); if (P2.some(([u, v]) => Math.hypot(u - X, v - a - z) < p.r + 2)) continue; k.add(p.o, X, 0, a + z, k.w.rnd() * 6); k.cyl(X, a + z, p.r, 0, Math.max(3.8, p.h)); } k.coin(P2[0][0], 1.2, P2[0][1] - 2.4); k.coin(-P2[1][0], 1, P2[1][1]); s.on.push(0, 0); s.dr.push(0); s.op.push(0); rs.push({ a, e, P2, fs, d, c }); }
    k.thimble(-7, 1, -4.6);
    return { len, s, smooth: { dr: 14 }, dark: 1, rs, host(dt, s) { rs.forEach((r, i) => { r.P2.forEach(([x, z], j) => { const on = k.near(k.w.chars[j ? 'g' : 'd'], x, z, 1.5) ? 1 : 0; if (on && !s.on[i * 2 + j]) k.emit('nail'); s.on[i * 2 + j] = on; }); if (s.on[i * 2] && s.on[i * 2 + 1] && !s.op[i]) { s.op[i] = 1; k.emit('good'); } if (s.op[i]) s.dr[i] = Math.min(1, s.dr[i] + dt * 0.8); }); }, tick(dt, s) { rs.forEach((r, i) => { r.c.on = s.dr[i] < 0.5; }); }, view(dt, s, t) { rs.forEach((r, i) => { r.d.position.y = 2.5 - s.dr[i] * 5.4; r.fs.forEach((f, j) => f(s.on[i * 2 + j], dt, t)); }); }, solve(s) { s.dr.fill(1); s.op.fill(1); }, hint: (w, s) => (s.op.every(Boolean) ? '' : `Je tu tma. Nájdi ${w === 'd' ? 'modré' : 'červené'} tlačidlo a počkaj na ňom`) };
  },

  // Kotúľajúce sa veci a dvojitá zámka
  roll(k, { n = 2 }) {
    const L = 24, len = n * L + 5, xs = [-6, -3, 0, 3, 6], s = { h: [], l: [], dr: [] }, gs = [], bs = []; k.floor(-7.6, 7.6, 0, -len);
    for (let g = 0; g < n; g++) { const a = -3 - g * L, e = a - L; k.cp(0, 0, a - 0.6); xs.forEach((x, j) => { const o = k.dyn(k.th.ball(1.05), x, 1.05, e); bs.push({ o, x, a: e + 7.2, b: a - 0.8, ph: (j * 2.13 + g) % 5.2, z: 0 }); }); const d = k.dyn(k.th.shutter(14.2), 0, 0, e), c = k.box(-10, 10, 0, 9, e - 0.4, e + 0.4, { wall: true }); for (const q of [-1, 1]) k.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 7, 16), M.varnish(0x9a5f34)), q * 7.3, 3.4, e); k.add(mesh(rbox(15.4, 0.8, 0.8, 0.3), M.varnish(0x9a5f34)), 0, 6.8, e);
      const lock = k.dyn(P.gear(1.1, 10, 0.3, M.metal(0xe2b050, 0.3)), -3, 2.6, e + 0.6); k.hold('h' + g, 3.6, 4.4, e + 0.7, (p, s) => !s.dr[g] && k.lp(p).z < e + 11, { prog: (s) => s.h[g] }); k.shoot('l' + g, -3, 2.6, e + 1, (p, s) => s.h[g] > 0.8 && s.l[g] > 0 && k.lp(p).z < e + 13, { disc: 0.7, pz: e + 1 }); k.coin(xs[g % 5], 0.9, a - 9); k.coin(xs[(g + 2) % 5], 0.9, a - 14); s.h.push(0); s.l.push(3); s.dr.push(0); gs.push({ e, d, c, lock }); }
    k.thimble(7, 1, -3 - L + 1.6);
    const zAt = (b, t) => b.a + ((t + b.ph) % 5.2) / 5.2 * (b.b - b.a + 4);
    return { len, s, smooth: { h: 14, dr: 14 }, gs, bs, zAt, xs, use(id, w, s) { const g = +id[1]; if (s.l[g] > 0) { s.l[g]--; k.emit('hit', 0.2, -3, 2.6, gs[g].e + 0.8, 0xffd890, 10); if (!s.l[g]) k.emit('good', 0.3); } }, host(dt, s) { gs.forEach((q, g) => { const h = k.held('h' + g); s.h[g] = near(s.h[g], h ? 1 : 0, dt * 1.4); if (!s.l[g]) s.dr[g] = Math.min(1, s.dr[g] + dt * 0.8); }); }, tick(dt, s) { bs.forEach((b) => { b.z = zAt(b, k.w.clock); }); gs.forEach((q, g) => { q.c.on = s.dr[g] < 0.6; }); }, view(dt, s, t) { bs.forEach((b) => { const o = b.z > b.b; b.o.visible = !o; b.o.position.z = b.z; b.o.rotation.x = b.z / 1.05; }); gs.forEach((q, g) => { q.d.position.y = s.dr[g] * 5.8 + s.h[g] * 0.12; q.lock.rotation.z = s.h[g] * 1.5 + s.l[g]; q.lock.visible = s.l[g] > 0; }); },
      hazard(c) { const p = k.lp(c.b.p); for (const b of bs) if (b.z < b.b && Math.hypot(p.x - b.x, p.z - b.z) < 1.35 && p.y < 1.9) return [b.x, k.z + b.z - 0.5]; }, solve(s) { s.dr.fill(1); s.l.fill(0); },
      hint: (w, s, z) => (s.l.every((l) => !l) ? '' : w === k.ho ? 'Vyhýbaj sa. Pri bráne podrž oko, aby sa ukázala zámka' : `Vyhýbaj sa. Keď ${NAME[k.ho]} podrží oko, zasiahni zámku trikrát`) };
  },
  boss: bossSeg, ...N, ...C, ...TASKS,

  // Minihry proti sebe
  arena(k, { mode }) {
    k.floor(-9, 9, 0, -22); k.cp(-4, 0, -11, { who: 'd' }); k.cp(4, 0, -11, { who: 'g' }); const s = { sc: [0, 0], t: mode === 'dodge' ? 90 : 60, cd: 3, it: [], end: 0, hp: [3, 3] }, os = [], bs = [];
    for (let i = 0; i < 6; i++) { const g = P.button(0.5, 0xffc93c); g.rotation.x = Math.PI / 2; os.push(k.dyn(grp(g), 0, -50, 0)); } for (let i = 0; i < 8; i++) bs.push({ o: k.dyn(k.th.ball(0.95), 0, -50, 0), ph: i * 0.9 }); for (const [a, b, c, d] of [[-9.5, -9, -22, 0], [9, 9.5, -22, 0], [-9, 9, 0, 0.5], [-9, 9, -22.5, -22]]) { k.box(a, b, 0, 9, c, d, { wall: true }); } for (const x of [-9, 9]) k.add(mesh(rbox(0.6, 1.4, 22.6, 0.25, 0.14, 'z'), M.varnish(0x9a5f34)), x, 0.5, -11); for (const z of [0.2, -22.2]) k.add(mesh(rbox(18.6, 1.4, 0.6, 0.25), M.varnish(0x9a5f34)), 0, 0.5, z);
    const pos = (b, i, t) => { const T = 4.2 - Math.min(1.8, (90 - s2().t) * 0.03), u = ((t + b.ph) % T) / T, l = -8 + ((i * 5 + Math.floor((t + b.ph) / T) * 7) % 9) * 2; return i % 2 ? { x: -8.4 + u * 16.8, z: -11 + l * 1.15 } : { x: l, z: -21.4 + u * 20.8 }; }; let S; const s2 = () => S || s; const act = (t, i) => mode === 'dodge' && i < 3 + (90 - s2().t) / 12 && s2().cd <= 0;
    return { len: 22, s, mode, versus: 1, host(dt, s) { if (s.end) return; if (s.cd > 0) { s.cd -= dt; return; } s.t = Math.max(0, s.t - dt); const cs = ['d', 'g'].map((w) => k.w.chars[w]); if (mode === 'collect') { while (s.it.length < 6) s.it.push([Math.random() * 15 - 7.5, -2 - Math.random() * 18]); s.it.forEach((q, j) => cs.forEach((c, i) => { if (q && k.near(c, q[0], q[1], 1.2)) { s.sc[i]++; k.emit('coin', 0, q[0], 0.8, q[1], 0xffc845, 8); s.it[j] = [Math.random() * 15 - 7.5, -2 - Math.random() * 18]; } })); } else s.sc = cs.map((c) => 3 - c.lost); if (!s.t || (mode === 'dodge' && s.sc.some((q) => q <= 0))) { s.end = 1; k.w.won = 1; } }, tick(dt, q) { S = q; if (mode === 'dodge') bs.forEach((b, i) => { Object.assign(b, act(q, i) ? pos(b, i, k.w.clock) : { x: 99, z: 99 }); }); }, view(dt, s, t) { os.forEach((o, i) => { const q = s.it[i]; o.position.set(q ? q[0] : 0, q ? 0.9 + Math.sin(t * 3 + i) * 0.1 : -50, q ? q[1] : 0); o.rotation.y = t * 2 + i; }); if (mode === 'dodge') bs.forEach((b) => { b.o.visible = b.x < 50; b.o.position.set(b.x, 0.95, b.z); b.o.rotation.x = t * 5; }); }, hazard(c) { if (mode !== 'dodge') return; const p = k.lp(c.b.p); for (const b of bs) if (b.x < 50 && Math.hypot(p.x - b.x, p.z - b.z) < 1.25 && p.y < 1.8) return [b.x, k.z + b.z]; }, hint: () => (mode === 'dodge' ? 'Kto dostane tri zásahy, prehral' : 'Kto nazbiera viac gombíkov za minútu?') };
  },
  finish(k) {
    k.floor(-6, 6, 0, -12); k.th.pad && k.deco(-6, 6, -2, -4, 0, 2); const a = k.add(mesh(new THREE.TorusGeometry(4, 0.4, 14, 44, Math.PI), M.varnish(0x9a5f34)), 0, 0.4, -6); const b = P.button(1, RED); b.rotation.x = Math.PI / 2; k.add(b, 0, 4.6, -5.7);
    return { len: 12, s: { sc: [0, 0], end: 0 }, versus: 1, mode: 'race', host(dt, s) { if (s.end) return; ['d', 'g'].forEach((w, i) => { const p = k.lp(k.w.chars[w].b.p); if (!s.end && p.z < -6 && p.y > -1) { s.sc[i] = 1; s.end = 1; k.w.won = 1; } }); }, hint: () => 'Do cieľa!' };
  },
};
