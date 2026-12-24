// Úloha na jednom mieste: podlaha, značky pre dvoch, priestor s doskou alebo stolom a brána na konci.
import { PI, gate, crew, go1, pads } from './u.js';
export const wallsX = (k, x, za, zb, h = 8) => { for (const s of [-1, 1]) k.box(s > 0 ? x : -x - 0.5, s > 0 ? x + 0.5 : -x, 0, h, za, zb, { wall: 1 }); };
export const h01 = (i, q) => { const v = Math.sin(i * 73.1 + q * 19.7) * 5417.3; return v - Math.floor(v); };
export function desk(k, s, o = {}) {
  const len = o.len || 32, BZ = o.BZ ?? -21, back = o.back ?? 1.8, front = o.front ?? 2.2, px = o.px || 2.6, pz = o.pz ?? -13.2; k.floor(-9.5, 9.5, 0, -len); wallsX(k, 9.5, 0, -len); k.deco(-9.5, 9.5, -1, -5, 0, 2); const blk = k.box(-9.5, 9.5, 0, 13, BZ - back, BZ + front, { wall: 1 });
  for (const x of [-7, 7]) k.coin(x, 0.9, -8); for (const x of [-4, 4]) k.coin(x, 0.9, -len + 4); k.thimble(8.6, 1, -7); const G = gate(k, -len + 3, 8), rd = pads(k), C = crew(k, { d: [-2.6, -11.4], g: [2.6, -11.4], label: o.label || 'Pridaj sa', out: { d: [-2, BZ - back - 1.6], g: [2, BZ - back - 1.6] }, pos: o.pos || ((w) => [w === 'd' ? -px : px, 0, pz, PI]) }); Object.assign(s, C.state, { v: 0 });
  return { len, BZ, C, rd, seat: (c, q) => C.seat(c, q), use: (id, w, q) => { C.use(id, w, q); }, tick(q) { G(q.v); blk.on = q.cx < 1; }, host(dt, q, done) { q.v = go1(q.v, q.cx >= 1, dt, 0.7); return C.host(dt, q, done); }, solve(q) { q.v = 1; C.solve(q); }, on: (q) => !!q.cgo && !q.cx, out: (p, q, lz) => (q.v > 0.2 && lz < BZ - back + 0.4 && lz > BZ - back - 9 ? { yaw: 0, pitch: 0.36, dist: Math.min(9, BZ - back - lz + 3), at: [p.x * 0.7, p.y + 1.3, lz - 2.6] } : null),
    near: (q, lz) => q.v < 0.2 && lz < -7 && lz > BZ + front - 0.5 || (q.cgo && !q.cx),
    *end(h, S) { h.i.act = h.i.jump = h.i.held = false; yield* C.leave(h, S); yield* h.wait(() => S().v >= 1); yield* h.go(h.sd * 1.5, -len + 5); yield* h.go(h.sd * 1.5, -len + 1); } };
}
