import * as THREE from 'three';
export const R = 0.45, H = 1.55;

export const box = (x0, x1, y0, y1, z0, z1, extra = {}) => ({ t: 'b', x0, x1, y0, y1, z0, z1, dx: 0, dy: 0, dz: 0, on: true, ...extra });
export const cyl = (x, z, r, y0, y1, extra = {}) => ({ t: 'c', x, z, r, y0, y1, dx: 0, dy: 0, dz: 0, on: true, ...extra });

export class Body {
  constructor() {
    this.p = new THREE.Vector3(); this.q = new THREE.Vector3(); this.v = new THREE.Vector3();
    this.grounded = false; this.ground = null; this.coyote = 0; this.buffer = 0; this.air = 1; this.stun = 0; this.inv = 0; this.yaw = Math.PI; this.landed = 0; this.jumped = false;
  }
  place(x, y, z) { this.p.set(x, y, z); this.q.copy(this.p); this.v.set(0, 0, 0); this.ground = null; }

  // inp: {x,z: želaný smer vo svete, jump: stlačené v tomto kroku, held}
  step(dt, inp, cols, rope, who) {
    const { p, v } = this;
    this.q.copy(p); this.landed = 0; this.jumped = false; this.bounced = null;
    this.stun = Math.max(0, this.stun - dt); this.inv = Math.max(0, this.inv - dt);
    const ctl = this.stun > 0 ? 0 : 1;
    if (this.ground && this.grounded) { p.x += this.ground.dx; p.z += this.ground.dz; if (this.ground.dy) p.y += this.ground.dy; }
    if (inp.jump && ctl) this.buffer = 0.13; else this.buffer -= dt;
    this.coyote = this.grounded ? 0.11 : this.coyote - dt;

    if (rope) {
      const ax = rope.x - p.x, az = rope.z - p.z;
      v.x += inp.x * 13 * dt * ctl; v.z += inp.z * 13 * dt * ctl;
      v.y -= 24 * dt; v.multiplyScalar(1 - 0.12 * dt);
      rope.len += (Math.min(rope.len, 5.3) - rope.len) * Math.min(1, dt * 5);
      p.addScaledVector(v, dt);
      const dx = p.x - rope.x, dy = p.y + 1.1 - rope.y, dz = p.z - rope.z, d = Math.hypot(dx, dy, dz);
      if (d > rope.len) {
        const nx = dx / d, ny = dy / d, nz = dz / d, k = d - rope.len;
        p.x -= nx * k; p.y -= ny * k; p.z -= nz * k;
        const vr = v.x * nx + v.y * ny + v.z * nz; if (vr > 0) { v.x -= nx * vr; v.y -= ny * vr; v.z -= nz * vr; }
      }
      const s = v.length(); if (s > 12.5) v.multiplyScalar(12.5 / s);
    } else if (this.water > 0) {
      // voda: držaním skoku hore, inak pomaly klesá; tesne pri hladine sa dá vyskočiť
      const sp = 5.4, ex = inp.x * sp * ctl - v.x, ez = inp.z * sp * ctl - v.z, e = Math.hypot(ex, ez), a = (this.stun > 0 ? 4 : 24) * dt; if (e > 0) { const k = Math.min(1, a / e); v.x += ex * k; v.z += ez * k; }
      const ty = inp.held && ctl ? Math.min(4.4, (this.water - 0.75) * 6) : -2; if (inp.jump && ctl && this.water < 1.7) { v.y = 10.4; this.air = 1; this.jumped = true; } else { if (inp.jump && ctl) v.y = Math.max(v.y, 3.6); v.y += Math.min(Math.max(ty - v.y, -15 * dt), 24 * dt); if (v.y < -5) v.y += 40 * dt; } this.buffer = 0; this.boost = 0;
      p.addScaledVector(v, dt);
    } else {
      const sp = 6.6, acc = (this.grounded ? 70 : 34) * dt;
      const ex = inp.x * sp * ctl - v.x, ez = inp.z * sp * ctl - v.z, e = Math.hypot(ex, ez);
      const a = this.stun > 0 ? acc * 0.12 : acc;
      if (e > 0) { const k = Math.min(1, a / e); v.x += ex * k; v.z += ez * k; }
      if (this.buffer > 0) {
        if (this.coyote > 0) { v.y = 10.4; this.buffer = this.coyote = 0; this.grounded = false; this.jumped = true; this.air = 1; }
        else if (this.air > 0) { v.y = 9.6; this.buffer = 0; this.air--; this.jumped = 2; }
      }
      if (this.boost && v.y < 3) this.boost = 0;
      if (!inp.held && v.y > 4 && !this.stun && !this.boost) v.y -= 40 * dt;
      v.y -= (v.y > 0 ? 25 : 33) * dt; v.y = Math.max(v.y, -22);
      p.addScaledVector(v, dt);
    }

    const was = this.grounded; this.grounded = false; this.ground = null;
    for (let it = 0; it < 2; it++) for (const c of cols) {
      if (!c.on || (c.only && c.only !== who)) continue;
      let nx, nz, d, rad;
      if (c.t === 'b') {
        if (p.x + R < c.x0 || p.x - R > c.x1 || p.z + R < c.z0 || p.z - R > c.z1) continue;
        nx = p.x - Math.min(Math.max(p.x, c.x0), c.x1); nz = p.z - Math.min(Math.max(p.z, c.z0), c.z1); d = Math.hypot(nx, nz); rad = R;
      } else { nx = p.x - c.x; nz = p.z - c.z; const l = Math.hypot(nx, nz); d = Math.max(0, l - c.r); rad = R; if (l > 1e-5) { nx = nx / l * (d || 1); nz = nz / l * (d || 1); } if (d >= R) continue; }
      if (d >= rad || p.y >= c.y1 + 0.02 && !(was && v.y <= 0 && p.y < c.y1 + 0.2) || p.y + H <= c.y0) continue;
      const slack = Math.max(0.32, -v.y * dt * 2);
      if (v.y <= (c.dy > 0 ? 3 : 0.01) && this.q.y >= c.y1 - slack - Math.max(0, c.dy) && !c.wall) {
        if (d > R * 0.72) continue;
        if (c.bo) { p.y = c.y1 + 0.03; v.y = c.bo; this.bounced = c; this.boost = 1; this.air = 1; this.buffer = 0; continue; }
        if (!was && v.y < -4) this.landed = -v.y;
        p.y = c.y1; v.y = 0; this.grounded = true; this.ground = c; this.air = 1; continue;
      }
      if (this.q.y + H <= c.y0 + 0.15 && v.y > 0) { p.y = c.y0 - H; v.y = 0; continue; }
      if (d < 1e-4) {
        if (c.t === 'c') { const l = Math.hypot(p.x - c.x, p.z - c.z) || 1; p.x = c.x + (p.x - c.x) / l * (c.r + R); p.z = c.z + (p.z - c.z) / l * (c.r + R); }
        else {
          const a = p.x - c.x0 + R, b = c.x1 - p.x + R, e = p.z - c.z0 + R, f = c.z1 - p.z + R, m = Math.min(a, b, e, f);
          if (m === a) p.x = c.x0 - R; else if (m === b) p.x = c.x1 + R; else if (m === e) p.z = c.z0 - R; else p.z = c.z1 + R;
        }
      } else {
        const k = (rad - d) / d; p.x += nx * k; p.z += nz * k;
        const ux = nx / d, uz = nz / d, vn = v.x * ux + v.z * uz; if (vn < 0) { v.x -= ux * vn; v.z -= uz * vn; }
      }
    }
  }
}
