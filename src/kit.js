// Stavebnica levelu: úseky idú za sebou v smere -Z, každý má vlastný stav `s`, ktorý počíta hostiteľ.
import * as THREE from 'three';
import { M, FADE } from './materials.js';
import { canvasTex, MADE } from './textures.js';
import { mesh, bakeStatic, rbox, worldUV, Q as LOD } from './geo.js';
import * as P from './models.js';
import { box, cyl } from './physics.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const BLUE = 0x2f8fa8, RED = 0xd8404a, GOLD = 0xf0c050;
export const near = (v, to, r) => v + Math.min(Math.max(to - v, -r), r);
const other = (w) => (w === 'd' ? 'g' : 'd');
let bull;
export const bullseye = () => (bull ||= new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0.12, map: canvasTex(128, 128, (k) => { [[62, '#fff3dd'], [50, '#2f8fa8'], [36, '#fff3dd'], [21, '#e2453c']].forEach(([r, f]) => { k.fillStyle = f; k.beginPath(); k.arc(64, 64, r, 0, 7); k.fill(); }); }) }));

export class Kit {
  constructor(w, i, y, z, sh) {
    Object.assign(this, { w, i, y, z, sh, ho: other(sh), th: w.theme, cols: [], targets: [], cps: [], coins: [], fx: [] });
    this.st = new THREE.Group(); this.dg = new THREE.Group(); for (const g of [this.st, this.dg]) g.position.set(0, y, z);
  }
  add(o, x, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { if (x === undefined) { this.st.add(o); return o; } o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s !== 1) o.scale.setScalar(s); this.st.add(o); return o; }
  dyn(o, x, y = 0, z = 0) { if (x !== undefined) o.position.set(x, y, z); this.dg.add(o); return o; }
  col(c) { c.y0 += this.y; c.y1 += this.y; if (c.t === 'b') { c.z0 += this.z; c.z1 += this.z; } else c.z += this.z; this.cols.push(c); return c; }
  box(x0, x1, y0, y1, za, zb, e) { return this.col(box(x0, x1, y0, y1, Math.min(za, zb), Math.max(za, zb), e)); }
  cyl(x, z, r, y0, y1, e) { return this.col(cyl(x, z, r, y0, y1, e)); }
  // presun valcového telesa vrátane unášania hráča
  move(c, x, top, z) { const Y = top + this.y, Z = z + this.z, h = c.y1 - c.y0; c.dx = x - c.x; c.dy = Y - c.y1; c.dz = Z - c.z; c.x = x; c.z = Z; c.y1 = Y; c.y0 = Y - h; }
  floor(x0, x1, za, zb, y = 0, h = 1.2) { this.th.floor(this, x0, x1, za, zb, y, h); return this.box(x0, x1, y - h, y, za, zb); }
  target(t) { t.id = this.i + ':' + t.id; t.seg = this.i; t.pos.y += this.y; t.pos.z += this.z; this.targets.push(t); return t; }
  setPos(t, x, y, z) { t.pos.set(x, y + this.y, z + this.z); }
  lp(p) { return { x: p.x, y: p.y - this.y, z: p.z - this.z }; }
  // terč na strieľanie; plocha je voliteľná, natočená podľa ry
  shoot(id, x, y, z, ok, o = {}) {
    if (o.disc !== 0) { const g = new THREE.Group(), r = o.disc || 0.6, b = mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.2, 0.2, 30), M.varnish(0x9a5f34)); b.rotation.x = Math.PI / 2; b.position.z = -0.12; g.add(b); const d = mesh(new THREE.CircleGeometry(r, 30), bullseye(), 0, 0, 0.01, false); g.add(d); g.rotation.y = o.ry || 0; (o.parent || this.dg).add(g); g.position.set(o.px ?? x, o.py ?? y, o.pz ?? z); o.obj = g; }
    return this.target({ id, kind: 'shoot', who: o.who || this.sh, pos: V(x, y, z), range: o.range || 20, ok, disc: o.obj, aim: o.aim, back: o.back });
  }
  hold(id, x, y, z, ok, o = {}) {
    const g = new THREE.Group(), m = M.metal(GOLD, 0.25); g.add(mesh(new THREE.TorusGeometry(0.46, 0.12, 12, 30), m), mesh(new THREE.SphereGeometry(0.17, 14, 10), m, 0, -0.6, 0)); (o.parent || this.dg).add(g); g.position.set(o.px ?? x, o.py ?? y, o.pz ?? z);
    return this.target({ id, kind: 'hold', who: o.who || this.ho, pos: V(x, y, z), range: o.range || 16, ok, obj: g, prog: o.prog, back: o.back });
  }
  // miesto, kde stačí stlačiť tlačidlo; who = '' znamená, že môže hocikto
  spot(id, who, x, y, z, r, label, ok) { return this.target({ id, kind: 'tap', who, pos: V(x, y + 0.9, z), range: r + 1.2, label, ok: (p, s) => Math.hypot(p.x - x, p.z - this.z - z) < r && Math.abs(p.y - this.y - y) < 2.2 && (!ok || ok(s, p)) }); }
  post(x, z, h, ring = 0.5) { this.add(mesh(new THREE.CylinderGeometry(0.15, 0.22, h, 14), M.varnish(0x9a5f34)), x - ring, h / 2, z); this.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, ring * 1.6, 10), M.varnish(0x9a5f34)), x - ring * 0.3, h, z, 0, 0, Math.PI / 2); this.cyl(x - ring, z, 0.24, 0, h); }
  coin(x, y, z) { this.coins.push({ k: 'c', x, y, z }); }
  thimble(x, y, z) { this.coins.push({ k: 't', x, y, z }); }
  cp(x, y, z, e = {}) { this.cps.push({ x, y: y + this.y, z: z + this.z, ...e }); }
  near(c, x, z, r, y = 0) { return !c.dead && !c.dn && Math.hypot(c.b.p.x - x, c.b.p.z - this.z - z) < r && Math.abs(c.b.p.y - this.y - y) < 0.7; }
  held(id) { const f = this.i + ':' + id; return this.w.chars.d.pull === f || this.w.chars.g.pull === f; }
  emit(s, h, x, y, z, c, n) { this.w.emit({ k: 'fx', s, h, b: x === undefined ? undefined : [x, y + this.y, z + this.z], c, n }); }
  // veci po okraji
  deco(x0, x1, za, zb, y, n) { for (let i = 0; i < n; i++) { const s = (i + this.i) % 2 ? 1 : -1, z = za + (zb - za) * ((i + 0.5) / n), p = this.th.prop(this.w.rnd); const x = s > 0 ? x1 - p.r - 0.15 : x0 + p.r + 0.15; this.add(p.o, x, y, z, this.w.rnd() * 6.28); this.cyl(x, z, p.r, y, y + p.h); } }
}

export class World {
  constructor(scene, def, seed, chars, emit) {
    this.scene = scene; this.def = def; this.theme = def.theme; this.chars = chars; this.emit = emit; this.clock = 0; this.time = 0; this.won = 0; this.segs = []; this.cps = []; this.items = []; this.targets = []; this.extra = [];
    let q = seed * 7919 + 13; this.rnd = () => { q = Math.imul(q ^ (q >>> 15), 2246822519) + 0x9e3779b9 | 0; let t = q ^ (q >>> 13); t = Math.imul(t, 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  }
  async build(B, progress) {
    let y = 0, z = 0; const G = this.scene; this.far = this.theme.backdrop(this); G.add(this.far.g);
    for (let i = 0; i < this.def.segs.length; i++) {
      const [type, p = {}] = this.def.segs[i], k = new Kit(this, i, y, z, p.flip ? 'g' : 'd'); LOD.lod = 0.55;
      const s = B[type](k, p); Object.assign(s, { k, type, p, i, y0: y, z0: z, z1: z - s.len, y1: y + (s.dy || 0) }); s.s ||= {};
      if (!k.cps.some((c) => c.z > z - 8)) { k.cp(0, 0, -2.4); k.cps.unshift(k.cps.pop()); } k.cps.forEach((c) => { c.seg = i; this.cps.push(c); });
      if (k.dyn) G.add(k.dg); s.st = bakeStatic(k.st, 1e4); G.add(s.st); this.segs.push(s); this.targets.push(...k.targets);
      for (const c of k.coins) { const n = this.items.length; this.items.push({ i: n, k: c.k, p: V(c.x, c.y + k.y, c.z + k.z), got: false, seg: i }); }
      y = s.y1; z = s.z1; progress?.((i + 1) / this.def.segs.length); await new Promise((r) => setTimeout(r, 0));
    }
    this.z1 = z; const ts = this.items.filter((i) => i.k === 't'), keep = ts.length > 5 ? new Set([0, 1, 2, 3, 4].map((j) => ts[Math.round(j * (ts.length - 1) / 4)])) : new Set(ts); this.items = this.items.filter((i) => i.k === 'c' || keep.has(i)); this.items.forEach((it, i) => { it.i = i; });
    for (const it of this.items) { const h = new THREE.Group(); if (it.k === 'c') { const g = P.button(0.4, 0xffc93c); g.children[0].material = M.metal(0xffc845, 0.22); g.rotation.x = Math.PI / 2; h.add(g); it.o = bakeStatic(h, 1e4); } else { it.o = P.thimble(); } it.o.position.copy(it.p); G.add(it.o); }
  }
  segAt(z) { for (const s of this.segs) if (z > s.z1) return s; return this.segs.at(-1); }
  setNear(z) { const i = this.segAt(z).i; this.cur = i; for (const s of this.segs) { const on = s.fin || (s.z1 < z + 26 && s.z0 > z - 105); s.near = Math.abs(s.i - i) <= 1; s.st.visible = s.k.dg.visible = on; } }
  colsFor(z) { const i = this.segAt(z).i; if (this._ci !== i) { this._ci = i; this._c = this.segs.filter((s) => Math.abs(s.i - i) <= 1).flatMap((s) => s.k.cols); } return this._c; }
  floorY(z) { const s = this.segAt(z); return Math.min(s.y0, s.y1) + (s.low || 0); }
  host(dt) { this.clock += dt; if (!this.won) this.time += dt; const { d, g } = this.chars, a = this.segAt(d.b.p.z).i, b = this.segAt(g.b.p.z).i; for (const s of this.segs) if (s.host && s.i >= Math.min(a, b) - 1 && s.i <= Math.max(a, b) + 1) s.host(dt, s.s); }
  tick(dt) { for (const s of this.segs) if (s.tick && (s.near || Math.abs(s.i - this.segAt(this.chars.d.b.p.z).i) <= 1 || Math.abs(s.i - this.segAt(this.chars.g.b.p.z).i) <= 1)) s.tick(dt, s.s); }
  // three.js skryje objekt len pri false; 0 alebo undefined by ho vykreslil
  show(s, dt, t) { s.view?.(dt, s.s, t); for (const o of s.k.dg.children) if (typeof o.visible !== 'boolean') o.visible = !!o.visible; }
  view(dt, cam) { const t = this.clock; FADE.uT.value = t; ['d', 'g'].forEach((w, i) => FADE.uWho.value[i].copy(this.chars[w].vis)); for (const s of this.segs) if (s.st.visible) this.show(s, dt, t); for (const it of this.items) { it.o.visible = !it.got && Math.abs(it.p.z - cam.z) < 70; if (it.o.visible) { it.o.rotation.y = t * 2 + it.i; it.o.position.y = it.p.y + Math.sin(t * 2.4 + it.i) * 0.12; } } for (const h of this.targets) { if (h.obj && !h.fix) h.obj.rotation.y = Math.sin(t * 2) * 0.35; } this.far.view?.(dt, cam, t); if (this.torch) this.torchTick(dt, t); }
  // baterka v ruke toho, kto je v úseku so svetlom
  torchTick(dt, t) { const q = this.torch, c = Object.values(this.chars).find((c) => { const s = this.segAt(c.vis.z); return s.torch === c.who && !c.dead; }), on = c && c.vis.z < this.segAt(c.vis.z).z0 - 1; q.k += ((on ? 1 : 0) - q.k) * Math.min(1, dt * 7); q.l.intensity = q.k * (230 + Math.sin(t * 31) * 7); q.cone.material.uniforms.a.value = q.k; q.cone.visible = q.hand.visible = q.k > 0.02; if (c) { const y = c.b.yaw, p = c.vis, x = Math.sin(y), z = Math.cos(y); q.hand.position.set(p.x + x * 0.5 - z * 0.25, p.y + 0.85, p.z + z * 0.5 + x * 0.25); q.hand.rotation.y = y; q.cone.position.set(p.x + x * 0.8, p.y + 0.85, p.z + z * 0.8); q.cone.rotation.set(0.06, y, 0, 'YXZ'); q.l.position.set(p.x + x * 0.6, p.y + 1.5, p.z + z * 0.6); q.l.target.position.set(p.x + x * 9, p.y - 0.4, p.z + z * 9); q.l.target.updateMatrixWorld(); } }
  use(id, who) { const s = this.segs[+id.split(':')[0]]; s?.use?.(id.split(':')[1], who, s.s); }
  target(id) { return this.targets.find((t) => t.id === id); }
  solveTo(n) { for (const s of this.segs) if (s.i < n) s.solve?.(s.s); }
  // sieť: stav blízkych úsekov, ostatné striedavo
  pack() { const a = this.segAt(this.chars.d.b.p.z).i, b = this.segAt(this.chars.g.b.p.z).i, o = {}; this._rr = ((this._rr || 0) + 1) % this.segs.length; for (const s of this.segs) if (Math.abs(s.i - a) <= 1 || Math.abs(s.i - b) <= 1 || s.i === this._rr) o[s.i] = s.s; return JSON.parse(JSON.stringify({ c: this.clock, t: this.time, w: this.won, s: o }, (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))); }
  unpack(m) { if (Math.abs(m.c - this.clock) > 0.2) this.clock = m.c; this.time = m.t; this.won = m.w; for (const i in m.s) { const s = this.segs[i]; if (s) s.net = m.s[i]; } }
  // Plynulé dorovnanie na stav hostiteľa. Tesne pri cieli sa hodnota nastaví presne, inak by sa k nule len blížila a zničená prekážka by ďalej zavadzala.
  follow(dt) {
    this.clock += dt; for (const s of this.segs) if (s.net) { const sm = s.smooth || {}, to = (a, n, r, z) => { if (Array.isArray(n)) return Array.isArray(a) && a.length === n.length && !(sm.id && z && a[0] !== n[0]) ? n.map((v, j) => to(a[j], v, r)) : [...n]; if (typeof n !== 'number' || typeof a !== 'number') return n; const d = Math.abs(n - a); return d > (sm.snap || 6) || d < 0.01 ? n : a + (n - a) * Math.min(1, dt * r); };
      for (const key in s.net) { const n = s.net[key], r = sm[key]; if (!r) s.s[key] = n; else if (Array.isArray(n)) s.s[key] = n.map((v, j) => to(s.s[key]?.[j], v, r, 1)); else if (key === 'yaw') s.s.yaw += Math.atan2(Math.sin(n - s.s.yaw), Math.cos(n - s.s.yaw)) * Math.min(1, dt * r); else s.s[key] = to(s.s[key], n, r); } }
  }
  dispose() { const kill = (g) => { this.scene.remove(g); g.traverse((o) => { o.geometry?.dispose(); if (o.material && o.userData.own) for (const m of [o.material].flat()) if (m && !m.userData.keep) m.dispose(); o.dispose?.(); }); }; for (const s of this.segs) { kill(s.st); kill(s.k.dg); } for (const i of this.items) kill(i.o); kill(this.far.g); for (const o of this.extra) kill(o); MADE.splice(0).forEach((t) => t.dispose()); }
}
