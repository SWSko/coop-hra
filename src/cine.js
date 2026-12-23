// Príbehové scénky pred levelom a po ňom: kamera, titulky a prechody.
import * as THREE from 'three';
const V3 = THREE.Vector3, sm = (k) => THREE.MathUtils.smootherstep(k, 0, 1), P = new V3(), Q = new V3();
const parts = (t) => t.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) || [t];
export function makeCine(kind, W, chars, def) {
  const boss = W.segs.find((s) => s.boss), fin = kind === 'out', say = parts(fin ? def.end : def.story), shots = [];
  const line = (n) => (n < say.length ? say[n] : ''), rest = (n) => say.slice(n).join(' ');
  const mid = () => P.addVectors(chars.d.vis, chars.g.vis).multiplyScalar(0.5);
  if (!fin) {
    const c = new V3(0, boss.y0, boss.z0 + boss.cz), h = W.segs[0].len, H = boss.p.tall || 1;
    shots.push({ d: 3.7, name: 1, txt: line(0), cam(k, o) { const a = -0.55 + sm(k) * 0.75; o.p.set(c.x + Math.sin(a) * 10.5 * H, c.y + 2.3 + k * 1.5, c.z + Math.cos(a) * 10.5 * H); o.t.set(c.x, c.y + 2.5 * H, c.z); } });
    // prelet nad cestou: výška sa drží nad úsekmi
    const zs = Math.min(-60, -h - 34), top = (z) => { const s = W.segAt(z); return Math.max(s.y0, s.y1); };
    shots.push({ d: 3.7, txt: line(1), cam(k, o) { const z = zs + (h * 0.4 + 10 - zs) * sm(k); let y = 0; for (let i = -1; i < 5; i++) y = Math.max(y, top(Math.min(-1, z - i * 7))); o.y = o.y === undefined ? y : o.y + (y - o.y) * 0.05; o.p.set(5.5 - k * 3, o.y + 7.5, Math.min(z + 9, 7)); o.t.set(0, o.y + 1.2, z - 8); } });
    shots.push({ d: 3.6, wave: 1, txt: rest(2), cam(k, o) { const m = mid(), a = 0.5 - sm(k) * 0.75; o.p.set(m.x + Math.sin(a) * 4.6, m.y + 1.5 + k * 0.4, m.z - Math.cos(a) * 4.6); o.t.set(m.x, m.y + 1.05, m.z); } });
  } else {
    if (boss) shots.push({ d: 3.4, txt: line(0), cam(k, o) { const a = 0.75 - sm(k) * 0.5, s = boss.s, H = boss.p.tall || 1; o.p.set(s.x + Math.sin(a) * 8.6 * H, boss.y0 + 3.4 - k * 0.5, boss.z0 + s.z + Math.cos(a) * 8.6 * H); o.t.set(s.x, boss.y0 + 1.7 * H * H, boss.z0 + s.z); } });
    shots.push({ d: 5, joy: 1, hold: 1, txt: def.fin ? line(1) : rest(boss ? 1 : 0) || line(0), cam(k, o) { const m = mid(), a = -0.35 + sm(Math.min(1, k)) * 0.6 + Math.max(0, k - 1) * 0.1; o.p.set(m.x + 0.9 + Math.sin(a) * 5, m.y + 1.75, m.z + Math.cos(a) * 5); o.t.set(m.x + 0.9 * Math.min(1, k), m.y + 1.15, m.z); } });
    // záver príbehu: polica v novom domove
    if (def.fin) {
      shots[1].d = 3.8; shots[1].hold = 0; const H = () => P.set(1, boss.y0, boss.z0 + boss.hz);
      shots.push({ d: 5, home: 1, txt: def.fin[0], cam(k, o) { const h = H(), a = sm(k); o.p.set(h.x - 9 + a * 6, h.y + 8.2 - a * 3.4, h.z + 15 - a * 3.5); o.t.set(h.x - 2.5 + a * 2.5, h.y + 5.2 - a * 1.7, h.z); } });
      shots.push({ d: 4.6, home: 1, wave: 1, txt: def.fin[1], cam(k, o) { const h = H(), a = 0.45 - sm(k) * 0.6; o.p.set(h.x + Math.sin(a) * 6.4, h.y + 2.7, h.z + Math.cos(a) * 6.4); o.t.set(h.x, h.y + 2.3, h.z); } });
      shots.push({ d: 6, home: 1, joy: 1, hold: 1, txt: def.fin[2], cam(k, o) { const h = H(), a = sm(Math.min(1, k)), e = Math.max(0, k - 1); o.p.set(h.x + 1.2 * a, h.y + 3.4 + a * 1.4, h.z + 7 + a * 6.5 + Math.min(4, e)); o.t.set(h.x + 1.2 * a, h.y + 2.4 + a * 1.1, h.z); } });
    }
  }
  const total = shots.reduce((s, q) => s + q.d, 0), o = { p: new V3(), t: new V3() };
  return {
    kind, total, t: 0, cur: -1, done: false,
    step(dt, camera) { this.t += dt; let u = this.t, i = 0; while (i < shots.length - 1 && u >= shots[i].d) u -= shots[i++].d; const s = shots[i], nw = i !== this.cur; if (nw) { this.cur = i; o.y = undefined; } if (this.t >= total) this.done = true; s.cam(s.hold ? u / s.d : Math.min(1, u / s.d), o); camera.position.copy(o.p); camera.lookAt(o.t); Q.copy(o.t); const left = s.d - u, more = i < shots.length - 1 || !fin; return { s, nw, focus: o.p.distanceTo(o.t), at: Q, black: Math.max(u < 0.35 ? 1 - u / 0.35 : 0, more && left < 0.3 ? 1 - left / 0.3 : 0) }; },
  };
}
