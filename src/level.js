import * as THREE from 'three';
import { M } from './materials.js';
import { canvasTex } from './textures.js';
import { rbox, lathe, curve, tube, mesh, bakeStatic, worldUV, compact, Q as LOD, seg as sg } from './geo.js';
import * as P from './models.js';
import { box, cyl } from './physics.js';

export const TOP = 9.4, ARENA = { x: 0, z: -112, r: 13 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BLUE = 0x2f8fa8, RED = 0xd8404a;

export const CHECKPOINTS = [[4, 0, 1], [-15.5, 0, -17.5], [-37.8, 0, -40.5], [-52.5, TOP, -55.5], [-68, TOP, -68.8], [-86, TOP, -87.4], [-98.5, TOP, -101.5]];
export function spawnFor(cp, who) {
  const c = CHECKPOINTS[cp], s = who === 'd' ? -1 : 1;
  return V(cp >= 4 && cp <= 5 ? s * 3.6 : cp === 2 && who === 'd' ? 3.7 : s * 1.3, c[1] + 1.2, c[2]);
}

export class Level {
  constructor(scene) {
    this.scene = scene; this.cols = []; this.targets = []; this.coins = []; this.t = 0;
    this.st = new THREE.Group(); this.dyn = new THREE.Group(); scene.add(this.dyn);
    LOD.lod = 0.3; this.room(); LOD.lod = 0.6; this.bench(); this.gap(); this.cabinet(); this.lanes(); this.arena(); this.bulbs(); this.makeCoins();
    scene.add(bakeStatic(this.st));
  }
  add(o, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s !== 1) o.scale.setScalar(s); this.st.add(o); return o; }
  col(...c) { this.cols.push(...c); return c[0]; }
  planks(x0, x1, z0, z1, y, h, colors, n) {
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) this.add(mesh(rbox(w - 0.05, h, Math.abs(z1 - z0), 0.16, 0.13, 'z'), M.varnish(colors[i % colors.length])), x0 + w * (i + 0.5), y - h / 2, (z0 + z1) / 2);
    this.col(box(x0, x1, y - h, y, Math.min(z0, z1), Math.max(z0, z1)));
  }

  room() {
    const wall = M.matte(0x8d6a5a), g = this.st, far = (o, ...a) => { o.traverse((q) => { q.castShadow = false; }); return this.add(o, ...a); };
    far(mesh(worldUV(new THREE.PlaneGeometry(240, 330), 0.02), M.wood(0x8a5a38, 0.7)), 0, -40, -90, 0, -Math.PI / 2);
    far(mesh(worldUV(new THREE.PlaneGeometry(240, 150), 0.02), wall), 0, 25, -205);
    far(mesh(worldUV(new THREE.PlaneGeometry(330, 150), 0.02), wall), -78, 25, -90, Math.PI / 2);
    far(mesh(worldUV(new THREE.PlaneGeometry(330, 150), 0.02), wall), 78, 25, -90, -Math.PI / 2);
    // okná so západom slnka
    const sky = canvasTex(256, 256, (k, W, H) => {
      const gr = k.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffc98a'); gr.addColorStop(0.45, '#ffb070'); gr.addColorStop(0.72, '#ff8f63'); gr.addColorStop(1, '#a8607a'); k.fillStyle = gr; k.fillRect(0, 0, W, H);
      k.fillStyle = 'rgba(255,240,200,.95)'; k.beginPath(); k.arc(150, 130, 22, 0, 7); k.fill();
      k.fillStyle = '#7d4a63'; k.beginPath(); k.moveTo(0, H); for (let x = 0; x <= W; x += 8) k.lineTo(x, 200 + Math.sin(x * 0.04) * 12 + Math.sin(x * 0.11) * 6); k.lineTo(W, H); k.fill();
    });
    const skyM = new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(2.1, 2.1, 2.1), fog: false });
    const win = (x, y, z, ry, w, h) => {
      const q = new THREE.Group(), fr = M.paint(0xf3e4cf, 0.3); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), skyM); q.add(p);
      for (const i of [-1, 0, 1]) { q.add(mesh(rbox(1.6, h + 3, 1.6, 0.5), fr, i * w / 2, 0, 0.6)); q.add(mesh(rbox(w + 3, 1.6, 1.6, 0.5), fr, 0, i * h / 2, 0.6)); }
      q.add(mesh(rbox(w + 8, 1.6, 6, 0.6), fr, 0, -h / 2 - 1, 2));
      for (const s of [-1, 1]) { const pts = []; for (let i = 0; i < 12; i++) pts.push(new THREE.Vector2(0, 0)); 
        for (let i = 0; i < 5; i++) q.add(mesh(new THREE.CylinderGeometry(1.7, 2.2, h + 12, 16), M.fabric(0xb5574c), s * (w / 2 + 3 + i * 2.4), -1, 2 + (i % 2) * 0.9)); }
      far(q, x, y, z, ry);
    };
    win(26, 28, -203, 0, 46, 48); win(-32, 28, -203, 0, 46, 48);
    win(77, 26, -40, -Math.PI / 2, 40, 46); win(77, 26, -120, -Math.PI / 2, 40, 46);
    // police s farebnými nádobami na ľavej stene
    const cs = [0xd9573f, 0xe9b13c, 0x4c9a8f, 0x3f6f9a, 0xe58aa0, 0x8fb25c, 0xf1dfc4];
    for (let r = 0; r < 4; r++) {
      far(mesh(rbox(12, 1.4, 210, 0.5, 0.05, 'z'), M.wood(0x9a6238)), -71, -6 + r * 16, -95);
      for (let i = 0; i < 19; i++) {
        const z = 2 - i * 10.8 - (r % 2) * 4, c = cs[(i * 3 + r * 2) % 7], k = (i * 7 + r * 3) % 5, y = -5.3 + r * 16;
        far(k === 0 ? P.jar(3, 9, c) : k === 1 ? P.tin(3.6, 8, c) : k === 2 ? P.spool(3.4, 9, c) : k === 3 ? P.plant() : P.mug(3, 7, c), -70, y, z, 0, 0, 0, k === 3 ? 2.6 : 1);
      }
    }
    // stôl a stoličky v diaľke, stoh kníh, klbká
    for (const [x, z, r, c] of [[-38, -30, 9, 0xe0702c], [34, -78, 11, 0x46a39a], [-36, -118, 12, 0xd8566a], [40, -150, 10, 0xe9b13c], [-28, -160, 8, 0x6b8fc0]]) {
      const b = new THREE.Group(); b.add(mesh(new THREE.SphereGeometry(r, 24, 16), M.yarn(c)));
      for (let i = 0; i < 9; i++) { const t = mesh(new THREE.TorusGeometry(r * 0.97, r * 0.09, 5, 28), M.yarn(c)); t.rotation.set(i * 0.7, i * 1.1, i * 0.4); b.add(t); }
      far(b, x, -40 + r, z);
    }
    // svetelné lúče
    const ray = canvasTex(64, 256, (k, W, H) => { const a = k.createLinearGradient(0, 0, 0, H); a.addColorStop(0, 'rgba(255,255,255,.9)'); a.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = a; k.fillRect(0, 0, W, H); k.globalCompositeOperation = 'destination-in'; const b = k.createLinearGradient(0, 0, W, 0); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,1)'); b.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = b; k.fillRect(0, 0, W, H); });
    this.rays = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(9 + (i % 3) * 5, 95), new THREE.MeshBasicMaterial({ map: ray, color: 0xffb56b, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.position.set(28, 18, -12 - i * 17); m.rotation.set(0, 0, -1.02); this.dyn.add(m); this.rays.push(m);
    }
    // prach vo vzduchu
    const n = 420, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 34; pos[i * 3 + 1] = Math.random() * 18 - 3; pos[i * 3 + 2] = (Math.random() - 0.5) * 40; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = canvasTex(32, 32, (k) => { const a = k.createRadialGradient(16, 16, 0, 16, 16, 16); a.addColorStop(0, '#fff'); a.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = a; k.fillRect(0, 0, 32, 32); });
    this.dot = dot;
    this.dust = new THREE.Points(pg, new THREE.PointsMaterial({ map: dot, color: 0xffd9a0, size: 0.13, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); this.dust.frustumCulled = false; this.dyn.add(this.dust);
  }

  bench() {
    this.planks(-8.4, 8.4, 8, -22, 0, 1.6, [0xc98d55, 0xd9a066, 0xbf8049, 0xd2955a], 5);
    this.add(mesh(rbox(17.6, 2, 1.4, 0.3, 0.13), M.varnish(0x9a5f34)), 0, -1.6, -21.2); this.add(mesh(rbox(1.4, 2, 30, 0.3, 0.13), M.varnish(0x9a5f34)), 7.6, -1.9, -7); this.add(mesh(rbox(1.4, 2, 30, 0.3, 0.13), M.varnish(0x9a5f34)), -7.6, -1.9, -7);
    for (const s of [-1, 1]) this.add(mesh(lathe(curve([[0, 0], [1.2, 0], [1.6, 4], [1, 8], [2, 20], [1.5, 34], [2, 38], [0, 38]], 50), 30, [3, 6]), M.varnish(0x9a5f34)), s * 6.5, -39.5, -18.5);
    // prekážky: kniha, pravítko, stoh kníh cez celú šírku
    const bk = (x, z, w, h, d, c, i, y = 0) => { this.add(P.book(w, h, d, c, i), x, y, z); this.col(box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2 + 0.1)); };
    bk(3.4, -5.2, 5, 0.9, 3.4, 0x2f7f86, 0);
    bk(-4.4, -9, 5.4, 1.1, 3.6, 0xb8433f, 1); 
    bk(-4.2, -13.4, 8, 1.3, 4, 0x3e5f8a, 2); bk(4.2, -13.4, 8, 1.3, 4, 0xc78a2c, 4); bk(-3.6, -13.6, 6.6, 1.1, 3.4, 0x6f8f4a, 3, 1.3); bk(4.4, -13.6, 6.8, 1.1, 3.4, 0x8f4a74, 5, 1.3);
    const cylP = (o, x, z, r, h, y = 0, ry = 0) => { this.add(o, x, y, z, ry); this.col(cyl(x, z, r, y, y + h)); };
    cylP(P.spool(0.95, 2.1, 0xe9b13c), -6.6, -2.2, 0.95, 2.4); cylP(P.spool(0.8, 1.5, 0x46a39a), -5.1, -1.2, 0.8, 1.7); cylP(P.spool(0.75, 1.6, 0xd8566a), -6.4, -0.2, 0.75, 1.8);
    cylP(P.mug(1.7, 3.6, 0x3f8f96), 6.4, -9.2, 1.75, 3.6, 0, -0.6);
    for (let i = 0; i < 4; i++) this.add(i % 2 ? P.pencil(8.5, 0.24, [0xe2a62c, 0x3f7fb0][i >> 1]) : P.brush(9, [0xc9403f, 0x4a9a6a][i >> 1], [0x7a4a2a, 0xe8d0a0][i >> 1]), 6.4 + Math.cos(i * 1.6) * 0.8, 0.5, -9.2 + Math.sin(i * 1.6) * 0.8, 0, Math.sin(i * 1.6) * 0.16, -Math.cos(i * 1.6) * 0.16);
    cylP(P.jar(1.3, 3, 0xe58aa0), -6.6, -18.4, 1.3, 3.3); cylP(P.jar(1, 2.4, 0x5aa9a0), -4.5, -19.6, 1, 2.6); cylP(P.tin(1.5, 2.6, 0xe2694a), 6.4, -18.6, 1.5, 2.6);
    this.add(P.tape(1.5), 5.6, 0, 1.6, -0.5); this.col(cyl(5.6, 1.6, 1.4, 0, 3));
    // ležiace ceruzky na preskočenie
    const pc = this.add(P.pencil(9.5, 0.34, 0xe2a62c), -3.5, 0.34, -4.2, 0, 0, -Math.PI / 2 ); pc.rotation.set(0, 0.06, -Math.PI / 2); pc.position.x = -7.6; this.col(box(-7.6, 1.6, 0, 0.62, -4.75, -4.1));
    for (const [x, z, r, c] of [[1.2, 2.8, 0.5, 0x46a39a], [-2.6, 3.2, 0.62, 0xe9b13c], [6.8, -3, 0.55, 0xd8566a], [2.2, -8, 0.6, 0xf1dfc4], [0.4, -18, 0.7, 0x5b86b5], [2.4, -19.3, 0.5, 0xe2694a]]) this.add(P.button(r, c), x, 0.01, z, x);
    for (const [x, z, a] of [[3.2, 3.4, 0.4], [-1.2, -7.6, 2.1], [1.4, -10.2, 1.1], [-2.4, -17.6, 2.6]]) { const s = this.add(P.screw(1.1, 0.2), x, 0.17, z); s.rotation.set(Math.PI / 2, 0, a); }
    this.shavings(-7, 7, 3, -20, 0, 22);
    this.rulerM = new THREE.MeshPhysicalMaterial({ map: P.rulerTex(), roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  }
  shavings(x0, x1, z0, z1, y, n) {
    const m = new THREE.MeshStandardMaterial({ color: 0xf0c78c, roughness: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < n; i++) {
      const g = new THREE.CylinderGeometry(0.16, 0.24, 0.2, 18, 1, true, 0, 4.4 + Math.random()); const o = mesh(g, m); this.add(o, THREE.MathUtils.lerp(x0, x1, Math.random()), y + 0.13, THREE.MathUtils.lerp(z0, z1, Math.random()), Math.random() * 6, Math.PI / 2 + Math.random() * 0.3, 0, 0.6 + Math.random() * 0.7);
    }
  }

  bullseye(c = '#e2453c') { return canvasTex(128, 128, (k) => { k.clearRect(0, 0, 128, 128); [[62, '#fff3dd'], [50, c], [36, '#fff3dd'], [21, c]].forEach(([r, f]) => { k.fillStyle = f; k.beginPath(); k.arc(64, 64, r, 0, 7); k.fill(); }); }); }

  gap() {
    // korková tabuľa
    this.add(mesh(rbox(0.7, 14, 21, 0.1, 0.28), M.cork()), -5.6, 4.6, -30);
    for (const y of [-2.4, 11.6]) this.add(mesh(rbox(1.2, 0.9, 22, 0.25), M.varnish(0x9a5f34)), -5.5, y, -30);
    for (const z of [-19.4, -40.6]) this.add(mesh(rbox(1.2, 14.8, 0.9, 0.25), M.varnish(0x9a5f34)), -5.5, 4.6, z);
    const note = (y, z, w, h, c, r) => { const p = mesh(new THREE.PlaneGeometry(w, h, 6, 6), M.matte(c)); const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, 0.12 * Math.pow(Math.max(0, -a.getY(i) / h + 0.3), 2) * 2); p.geometry.computeVertexNormals(); this.add(p, -5.2, y, z); p.rotation.set(0, Math.PI / 2, 0); p.rotateZ(r);
      const pin = mesh(lathe(curve([[0, 0], [0.08, 0.02], [0.1, 0.25], [0.24, 0.32], [0.2, 0.48], [0, 0.55]], 20), 20), M.paint(0xd8404a, 1)); this.add(pin, -5.2, y + h * 0.4, z, 0, 0, -Math.PI / 2); };
    note(3.4, -24.5, 3, 3.6, 0xfff0c9, 0.08); note(2.6, -28.6, 2.6, 2.6, 0xf6b8b0, -0.1); note(3.8, -33, 3.4, 2.6, 0xbfe0d6, 0.05); note(2, -37, 2.4, 3.2, 0xfff0c9, -0.06); note(9.4, -22, 2, 2, 0xbfe0d6, 0.1); note(9.6, -38.4, 2, 2, 0xf6b8b0, -0.1);
    const be = new THREE.MeshStandardMaterial({ map: this.bullseye(), transparent: true, roughness: 0.9 });
    this.nails = [];
    [-25.5, -30.5, -35.2].forEach((z, i) => {
      const t = mesh(new THREE.CircleGeometry(0.95, 36), be, -5.22, 7.2, z, false); t.rotation.y = Math.PI / 2; this.dyn.add(t);
      const n = P.nail(3.4); n.rotation.z = -Math.PI / 2; n.position.set(-3.7, 7.2, z); n.scale.set(1.25, 1, 1.25); n.visible = false; this.dyn.add(n); this.nails.push(n);
      this.targets.push({ id: 'c' + i, kind: 'nail', pos: V(-5, 7.2, z), range: 19, ok: (p, W) => !W.nails[i] && p.z > -40 });
      this.targets.push({ id: 's' + i, kind: 'swing', pos: V(-2.4, 7.2, z), range: 9.5, ok: (p, W) => !!W.nails[i] && p.z < -18 });
    });
    // most z pravítka
    this.bridge = new THREE.Group(); this.bridge.position.set(3.7, -0.16, -38); this.dyn.add(this.bridge);
    const pl = mesh(new THREE.BoxGeometry(16.2, 0.32, 3), this.rulerM); const rg = rbox(16.2, 0.32, 3, 0.1); { const u = rg.attributes.uv, q = rg.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) / 16.2 + 0.5, q.getZ(i) / 3 + 0.5); } pl.geometry = rg; pl.rotation.y = -Math.PI / 2; pl.position.z = 8.05; this.bridge.add(pl);
    for (const s of [-1, 1]) { const h = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 20), M.metal(0xe2b050)); h.rotation.z = Math.PI / 2; h.position.set(s * 1.1, 0.05, 0); this.bridge.add(h); }
    this.bridgeCol = this.col(box(2.2, 5.2, -0.32, 0, -38, -21.8, { on: false }));
    // cievka s okom, ktorá drží most
    this.add(P.spool(1.1, 2.4, 0xd8404a), 6.6, 0, -43.5); this.col(cyl(6.6, -43.5, 1.1, 0, 2.6));
    this.hook('bridge', 6.6, 3.5, -43.5, (p, W) => !W.bridge && p.z < -37);
  }
  hook(id, x, y, z, ok, parent, range = 15) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.add(mesh(new THREE.TorusGeometry(0.46, 0.12, 14, 34), M.metal(0xf0c050, 0.25))); g.add(mesh(new THREE.SphereGeometry(0.17, 18, 14), M.metal(0xf0c050, 0.25), 0, -0.6, 0)); (parent || this.dyn).add(g);
    const t = { id, kind: 'pull', pos: V(x, y, z), range, ok, obj: g }; this.targets.push(t); return t;
  }

  cabinet() {
    this.planks(-8.4, 8.4, -38, -53, 0, 1.6, [0xb97848, 0xc98d55, 0xad6c3d], 4);
    this.shavings(-7, 7, -40, -48, 0, 9);
    const mint = M.paint(0x7fb8a4, 0.4), cream = M.paint(0xf6e6cb, 0.5), brass = M.metal(0xe8bd55, 0.28);
    this.add(mesh(rbox(15, 1.0, 7.2, 0.35), mint), 0, 8.95, -55.2); this.add(mesh(rbox(14.6, 8.7, 5.4, 0.2), mint), 0, 4.35, -55.6);
    for (const s of [-1, 1]) this.add(mesh(rbox(0.5, 8.4, 6, 0.2), mint), s * 7.1, 4.2, -55);
    this.col(box(-7.5, 7.5, 0, TOP, -58.8, -52));
    this.drawers = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const x = (c - 1) * 4.6, y = 0.35 + r * 2.35, mv = r === c;
      const front = new THREE.Group();
      front.add(mesh(rbox(4.35, 2.1, 0.34, 0.15), cream, 0, 1.05, 0)); front.add(mesh(rbox(3.7, 1.5, 0.12, 0.06), M.paint(mv ? 0xf0a65c : 0xead4b0, 0.4), 0, 1.05, 0.16));
      if (!mv) { front.add(mesh(lathe(curve([[0.12, 0], [0.13, 0.15], [0.32, 0.3], [0.26, 0.48], [0, 0.54]], 22), 26), brass, 0, 1.05, 0.2)); front.children.at(-1).rotation.x = Math.PI / 2; this.add(front, x, y, -52.75); continue; }
      const d = new THREE.Group(); d.position.set(x, y, -52.7); this.dyn.add(d); d.add(front);
      d.add(mesh(rbox(4.1, 0.2, 3.6, 0.06), M.wood(), 0, 0.12, -1.9)); for (const s of [-1, 1]) d.add(mesh(rbox(0.2, 1.8, 3.6, 0.06), M.wood(), s * 1.95, 1, -1.9));
      const cl = [[0xe58aa0, 0xf1dfc4, 0x46a39a], [0x5b86b5, 0xe9b13c, 0xf1dfc4], [0xd8566a, 0x8fb25c, 0xe9b13c]][r];
      cl.forEach((q, k) => d.add(mesh(rbox(3.6, 0.62, 3.3, 0.28), M.fabric(q), 0, 0.5 + k * 0.6, -1.9)));
      const cork = mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.25, 26), M.cork(), -1.35, 2.13, -0.25); d.add(cork);
      const be = mesh(new THREE.CircleGeometry(0.36, 26), new THREE.MeshStandardMaterial({ map: this.bullseye(), transparent: true }), -1.35, 2.262, -0.25, false); be.rotation.x = -Math.PI / 2; d.add(be);
      const n = P.nail(1.7); n.position.set(-1.35, 2.75, -0.25); n.visible = false; d.add(n);
      const h = this.hook('dr' + r, 0, 1.05, 0.62, (p, W) => !W.dl[r] && p.z < -38 && p.z > -53.5, d);
      const co = this.col(box(x - 2.15, x + 2.15, y, y + 2.1, -55, -52.5));
      const nt = { id: 'dn' + r, kind: 'nail', pos: V(x - 1.35, y + 2.5, 0), range: 19, ok: (p, W) => !W.dl[r] && W.de[r] > 0.85 && p.z > -53.5 }; this.targets.push(nt);
      compact(d, [h.obj, n]); this.drawers.push({ g: d, n, h, co, nt, y, x, z: -52.7 });
    }
    this.add(P.plant(), -6.3, TOP, -57, 0, 0, 0, 0.8); this.col(cyl(-6.3, -57, 1.1, TOP, TOP + 1.8)); 
    this.add(P.jar(0.9, 2.2, 0xe9b13c), 6.4, TOP, -57); this.col(cyl(6.4, -57, 0.9, TOP, TOP + 2.4));
    this.add(P.tin(1.4, 2.4, 0x5b86b5), -7, 0, -43.4); this.col(cyl(-7, -43.4, 1.4, 0, 2.4));
  }

  lanes() {
    const c = [0xd2955a, 0xc07d47, 0xdda56c];
    this.planks(-7.6, -0.05, -58.4, -76, TOP, 1.1, c, 3); this.planks(-7.6, -0.05, -86, -98.6, TOP, 1.1, c, 3); this.planks(0, 7.6, -58.4, -98.6, TOP, 1.1, [c[2], c[0], c[1]], 3);
    for (const z of [-60, -74, -88]) this.add(mesh(rbox(1.4, 30, 1.4, 0.4, 0.13), M.varnish(0x8a5330)), 4, TOP - 16, z);
    this.add(P.spool(3.4, 20, 0x46a39a), -4, TOP - 21.2, -67); this.add(P.spool(3.4, 20, 0xe9b13c), -4, TOP - 21.2, -92);
    // brány
    const gate = (x, col, who, face) => {
      const m = M.fabric(col), g = new THREE.Group();
      g.add(mesh(new THREE.TorusGeometry(3.1, 0.24, 14, 40, Math.PI), M.varnish(0x9a5f34), 0, 1.6, 0)); for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.8, 20), M.varnish(0x9a5f34), s * 3.1, 0.8, 0));
      for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI, X = Math.cos(a) * 2.8, Y = 1.6 + Math.sin(a) * 2.8, L = Math.max(0.35, (Y - 2.7)); if (Y < 2.9) continue; g.add(mesh(new THREE.CapsuleGeometry(0.33, L * 0.8, 6, 14), m, X, Y - L * 0.55, 0)); }
      const e = face(); e.position.set(0, 4.75, 0.2); g.add(e); this.add(g, x, TOP, -61); this.col(box(x < 0 ? -10 : -0.2, x < 0 ? 0.2 : 10, TOP - 4, TOP + 9, -61.2, -60.8, { only: who, wall: true }));
    };
    gate(-3.8, BLUE, 'g', () => { const q = new THREE.Group(), n = P.nail(1.5); n.rotation.z = 0.5; q.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 36), M.paint(BLUE, 1))); q.children[0].rotation.x = Math.PI / 2; n.position.z = 0.3; q.add(n); return q; });
    gate(3.8, RED, 'd', () => { const b = P.button(0.8, RED); b.rotation.x = Math.PI / 2; return b; });
    // plot z ceruziek
    const pc = [0xe2a62c, 0x3f7fb0, 0xd8566a, 0x5a9a62, 0x8a62a8];
    for (let i = 0; i < 20; i++) { const z = -62.5 - i * 1.55; this.add(P.pencil(2.9 + (i % 3) * 0.35, 0.17, pc[i % 5]), 0, TOP - 0.2, z, i); }
    this.add(mesh(rbox(0.12, 0.5, 31, 0.05), M.fabric(0xfff1dc)), 0.2, TOP + 1.1, -77.2);
    this.col(box(-0.22, 0.22, TOP - 6, TOP + 12, -92.4, -61, { wall: true }));

    // L1: závažie
    this.weight = new THREE.Group(); this.dyn.add(this.weight); const br = M.metal(0xe2a94c, 0.3);
    this.weight.add(mesh(lathe(curve([[0, 0], [1.75, 0], [1.9, 0.3], [1.8, 2.3], [1.5, 2.8], [0.6, 3], [0.45, 3.3], [0.7, 3.7], [0.45, 4.05], [0, 4.1]], 46), 44), br)); this.weight.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 40, 8), M.yarn(0xd8404a), 0, 24, 0));
    const wl = canvasTex(256, 128, (k) => { k.fillStyle = '#6b3d12'; k.font = '800 92px "Baloo 2"'; k.textAlign = 'center'; k.fillText('1 kg', 128, 96); }); const lab = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.95, 1.3, 30, 1, true, -0.65, 1.3), new THREE.MeshStandardMaterial({ map: wl, transparent: true, roughness: 0.6 })); lab.position.y = 1.4; this.weight.add(lab);
    this.weightCol = this.col(box(-10, -0.2, TOP, TOP + 9, -67.3, -64.9, { wall: true }));
    for (const x of [-6.5, -0.95]) this.add(P.spool(0.85, 3.4, x < -3 ? 0x5b86b5 : 0xe9b13c), x, TOP, -66); this.col(box(-10, -5.7, TOP, TOP + 9, -66.8, -65.2, { wall: true }), box(-1.7, 0, TOP, TOP + 9, -66.8, -65.2, { wall: true }));
    this.pulley(1.1, -66, 'w', (p, W) => p.x > 0.3 && p.z < -60 && p.z > -73 && W.wdone < 1);
    // L2: výťah
    this.lift = new THREE.Group(); this.dyn.add(this.lift);
    this.lift.add(mesh(lathe(curve([[0, -0.5], [1.9, -0.5], [2.1, -0.25], [1.95, 0], [0, 0]], 24), 44), M.cork())); this.lift.children[0].geometry.dispose(); this.lift.children[0].geometry = worldUV(lathe([[0, -0.5], [1.95, -0.5], [2.1, -0.38], [2.1, -0.12], [1.98, 0], [0, 0]], 44), 0.3);
    const tr = mesh(new THREE.TorusGeometry(2.1, 0.13, 12, 48), br, 0, -0.25, 0); tr.rotation.x = Math.PI / 2; this.lift.add(tr);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; const s = mesh(new THREE.CylinderGeometry(0.045, 0.045, 30, 6), M.yarn(0xd8404a), Math.cos(a) * 2.1, 14.8, Math.sin(a) * 2.1); this.lift.add(s); }
    this.liftCol = this.col(cyl(-3.8, -81, 2.1, 0, 1)); 
    this.pulley(1.1, -81, 'l', (p, W) => p.x > 0.3 && p.z < -73 && p.z > -91 && W.ldone < 1);
    // vrtule
    this.fans = [-72.6, -90].map((z, i) => {
      const g = new THREE.Group(); g.position.set(3.8, TOP + 3.3, z); this.dyn.add(g);
      this.add(mesh(new THREE.TorusGeometry(3.35, 0.17, 14, 60), M.metal(0xcfd4da, 0.3)), 3.8, TOP + 3.3, z);
      const rot = new THREE.Group(); g.add(rot);
      for (let k = 0; k < 4; k++) { const s = new THREE.Shape(); s.moveTo(-0.3, 0.3); s.bezierCurveTo(-1.0, 1.4, -0.95, 3.0, 0, 3.1); s.bezierCurveTo(0.95, 3.0, 0.8, 1.4, 0.3, 0.3); s.closePath(); const b = mesh(worldUV(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 })), M.paint([0xe2694a, 0xf2c14a][k % 2], 1)); b.rotation.order = 'ZYX'; b.rotation.set(0, 0.28, k * Math.PI / 2); rot.add(b); }
      const hub = mesh(new THREE.SphereGeometry(0.55, 28, 18), M.metal(0xe8bd55, 0.25)); hub.scale.z = 0.75; rot.add(hub);
      const n = P.nail(1.6); n.rotation.x = Math.PI / 2; n.position.set(0.0, 0, 0.9); n.visible = false; g.add(n);
      this.targets.push({ id: 'f' + i, kind: 'nail', pos: V(3.8, TOP + 3.3, z + 0.5), range: 17, ok: (p, W) => p.x < -0.2 && W.pin[i] <= 0 && Math.abs(p.z - z) < 14 && p.z < -61 });
      compact(g, [rot, n]); return { z, rot, n, a: 0, sp: 5 };
    });
    // tlačidlá a brána
    this.btns = [[-3.8, BLUE], [3.8, RED]].map(([x, col]) => {
      this.add(mesh(lathe(curve([[0, 0], [1.6, 0], [1.65, 0.14], [1.35, 0.22], [0, 0.2]], 24), 44), M.metal(0xd9dde2, 0.3)), x, TOP, -95); const g = new THREE.Group(); g.position.set(x, TOP + 0.12, -95); this.dyn.add(g);
      g.add(mesh(lathe(curve([[1.25, 0], [1.25, 0.2], [1.05, 0.34], [0, 0.4]], 22), 44), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 1, emissive: col, emissiveIntensity: 0.15 }))); return g;
    });
    this.halves = [-1, 1].map((s) => {
      const g = new THREE.Group(); g.position.set(s * 7.4, TOP, -97.6); this.dyn.add(g);
      const m = mesh(rbox(7.35, 6, 0.5, 0.24, 0.14, 'x'), M.varnish(s < 0 ? 0x8fb6b4 : 0xdb9a80), -s * 3.7, 3, 0); g.add(m);
      const h = new THREE.Shape(); h.moveTo(0, -1.5); h.bezierCurveTo(-0.5, -0.9, -1.75, -0.2, -1.6, 0.75); h.bezierCurveTo(-1.45, 1.5, -0.4, 1.6, 0, 0.75); h.closePath();
      const he = mesh(worldUV(new THREE.ExtrudeGeometry(h, { depth: 0.16, bevelSize: 0.05, bevelThickness: 0.08, bevelSegments: 4 })), M.paint(s < 0 ? BLUE : RED, 1), -s * 7.33, 3.2, 0.22); if (s > 0) { he.geometry.scale(-1, 1, 1); const ix = he.geometry; const p = ix.attributes.position, n = ix.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const at of [p, n]) for (const q of ['X', 'Y', 'Z']) { const a = at['get' + q](i); at['set' + q](i, at['get' + q](i + 2)); at['set' + q](i + 2, a); } } g.add(he);
      for (let k = 0; k < 2; k++) g.add(mesh(rbox(6.4, 0.5, 0.2, 0.08), M.metal(0xe2b050, 0.35), -s * 3.7, 1 + k * 4.1, 0.3)); return g;
    });
    this.doorCol = this.col(box(-10, 10, TOP, TOP + 9, -97.9, -97.3, { wall: true }));
  }
  pulley(x, z, id, ok) {
    this.add(mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.2, 20), M.varnish(0x9a5f34)), x - 0.4, TOP + 2.1, z);
    const g = P.gear(0.75, 12, 0.22, M.metal(0xe2b050, 0.35)); g.rotation.y = Math.PI / 2; g.position.set(x - 0.4, TOP + 4.3, z); this.dyn.add(g); (this.gears ||= {})[id] = g; this.hook(id, x + 0.5, TOP + 3.1, z, ok);
    this.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), M.yarn(0xd8404a)), x + 0.5, TOP + 4.0, z);
    this.col(cyl(x - 0.4, z, 0.25, TOP, TOP + 4));
  }

  arena() {
    const { x, z, r } = ARENA;
    const emb = canvasTex(1024, 1024, (k, W) => {
      k.fillStyle = '#f5e6cd'; k.fillRect(0, 0, W, W); k.translate(512, 512);
      const st = (x0, y0, x1, y1, w, c) => { k.strokeStyle = c; k.lineWidth = w; k.lineCap = 'round'; k.beginPath(); k.moveTo(x0, y0); k.lineTo(x1, y1); k.stroke(); };
      for (let i = 0; i < 150; i++) { const a = i / 150 * 6.283; st(Math.cos(a) * 452, Math.sin(a) * 452, Math.cos(a + 0.028) * 452, Math.sin(a + 0.028) * 452, 7, i % 2 ? '#c9414a' : '#2f8fa8'); }
      const fl = (cx, cy, R, c1, c2, n) => { for (let p = 0; p < n; p++) { const a = p / n * 6.283, px = cx + Math.cos(a) * R * 0.62, py = cy + Math.sin(a) * R * 0.62; for (let j = -7; j <= 7; j++) { const q = j / 7, w = Math.sqrt(1 - q * q * 0.92) * R * 0.44, ox = -Math.sin(a) * q * R * 0.3, oy = Math.cos(a) * q * R * 0.3; st(px + ox - Math.cos(a) * w * 0.9, py + oy - Math.sin(a) * w * 0.9, px + ox + Math.cos(a) * w, py + oy + Math.sin(a) * w, R * 0.05, (j + 7) % 3 ? c1 : c2); } } for (let j = 0; j < 40; j++) { const a = j * 2.4, q = Math.sqrt(j / 40) * R * 0.22; k.fillStyle = j % 2 ? '#e9a92c' : '#c98618'; k.beginPath(); k.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, R * 0.035, 0, 7); k.fill(); } };
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2, X = Math.cos(a) * 335, Y = Math.sin(a) * 335;
        for (let j = 0; j < 26; j++) { const b = a + 0.12 + j / 26 * 0.55, q = 335 + Math.sin(j * 0.5) * 16; st(Math.cos(b) * q, Math.sin(b) * q, Math.cos(b + 0.02) * (335 + Math.sin((j + 1) * 0.5) * 16), Math.sin(b + 0.02) * (335 + Math.sin((j + 1) * 0.5) * 16), 7, '#5d8a4c'); if (j % 5 === 2) for (let l = -4; l <= 4; l++) { const bx = Math.cos(b) * q, by = Math.sin(b) * q, d = j % 2 ? 1 : -1; st(bx + l * 3, by, bx + l * 3 + Math.cos(b) * d * (30 - Math.abs(l) * 5), by + Math.sin(b) * d * (30 - Math.abs(l) * 5), 4, l % 2 ? '#7fae62' : '#5d8a4c'); } }
        fl(X, Y, i % 2 ? 78 : 62, i % 2 ? '#d8404a' : '#e58aa0', i % 2 ? '#a92a35' : '#c9607c', i % 2 ? 6 : 8); }
      fl(0, 0, 175, '#2f8fa8', '#1f6d86', 10);
    });
    const weave = M.fabric(0xffffff).normalMap.clone(); weave.repeat.set(7, 7); weave.needsUpdate = true;
    const fm = M.mapped('emb', emb, { roughness: 1, normalMap: weave, sheen: 0.4, sheenColor: new THREE.Color(0xffe8c8) });
    const f = mesh(new THREE.CylinderGeometry(r, r, 0.3, 72), fm, x, TOP - 0.15, z); this.dyn.add(f); f.castShadow = false;
    for (const [q, t, c] of [[r + 0.25, 0.42, 0xc98848], [r + 1.0, 0.36, 0xa86a3a]]) { const o = mesh(new THREE.TorusGeometry(q, t, 16, 96), M.varnish(c)); o.scale.z = 1.7; this.add(o, x, TOP - 0.35, z, 0, Math.PI / 2); }
    this.add(P.screw(3, 0.6), x + r + 2.6, TOP - 0.3, z - 1, 0, 0, -Math.PI / 2 ); this.add(P.spool(10, 30, 0xd8566a), x, TOP - 31.4, z);
    this.col(cyl(x, z, r + 0.9, TOP - 1.4, TOP)); 
    for (let i = 0; i < 9; i++) { const a = 0.55 + i * 0.63; if (Math.abs(a - 1.57) < 0.5) continue; const R = r + 7 + (i % 3) * 3, X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R * (Math.sin(a) > 0 ? 0.6 : 1); if (Z > z + 5) continue; const o = [() => P.pencil(26, 1, 0xe2a62c), () => P.brush(28, 0x3f7fb0, 0xe8d0a0), () => P.spool(3.4, 14, 0x46a39a), () => P.pencil(24, 1, 0xd8566a)][i % 4](); if (i % 4 === 1) o.scale.set(3, 1, 3); this.add(o, X, TOP - 12 - (i % 2) * 3, Z, 0, Math.sin(a) * 0.12, -Math.cos(a) * 0.12); }
    const b = this.boss = P.makeBoss(); b.root.position.set(x, TOP, z - 3); this.dyn.add(b.root); b.root.scale.setScalar(0.92);
    this.bossHook = { id: 'bh', kind: 'pull', pos: V(0, 0, 0), range: 20, ok: (p, W) => W.boss.st === 'tired', obj: b.hook }; this.bossNail = { id: 'bn', kind: 'nail', pos: V(0, 0, 0), range: 22, ok: (p, W) => W.boss.st === 'tired' && W.boss.jaw > 0.62 }; this.targets.push(this.bossHook, this.bossNail);
  }

  bulbs() {
    const cols = [0xffc36b, 0xff9a5a, 0xffd890, 0x8fe0d0], pos = [];
    const run = (x, y, z0, z1) => { const n = Math.ceil(Math.abs(z1 - z0) / 8), pts = []; for (let i = 0; i <= n * 8; i++) { const t = i / 8, k = (t % 1) * 2 - 1; const p = [x + Math.sin(t) * 0.3, y - 1.5 * (1 - k * k), z0 + (z1 - z0) * i / (n * 8)]; pts.push(p); if (i % 2 === 1) pos.push(p); }
      const w = mesh(tube(pts, 0.035, n * 14, 5), M.matte(0x33302c)); w.castShadow = false; this.st.add(w);
      for (let i = 0; i <= n; i++) { const pz = z0 + (z1 - z0) * i / n; this.add(P.pencil(y + (pz < -58 ? -TOP : 0) + 2.4, 0.2, [0x3f7fb0, 0xe2a62c, 0xd8566a][i % 3]), x, (pz < -58 ? TOP : 0) - 1.6, pz); } };
    run(8.9, 5.6, 6, -20); run(-8.9, 5.6, 6, -18); run(8.9, 5.8, -39, -50); run(8.3, TOP + 6, -60, -98); run(-8.3, TOP + 6, -60, -98);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; pos.push([ARENA.x + Math.cos(a) * (ARENA.r + 0.95), TOP + 0.42, ARENA.z + Math.sin(a) * (ARENA.r + 0.95)]); }
    cols.forEach((c, k) => { const l = pos.filter((_, i) => i % 4 === k), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 9, 7), M.glow(c, 4.5), l.length), m = new THREE.Matrix4(); l.forEach((p, i) => im.setMatrixAt(i, m.makeScale(1, 1.3, 1).setPosition(p[0], p[1] - 0.17, p[2]))); this.dyn.add(im); im.frustumCulled = false; });
  }

  makeCoins() {
    const P0 = [[0, 0.9, -2], [3.4, 1.9, -5.2], [-4.4, 2.1, -9], [-4, 3.4, -13.6], [4.4, 3.4, -13.6], [0.4, 0.9, -18], [-2.4, 2.6, -28], [-2.4, 2.6, -33], [3.7, 1, -27], [3.7, 1, -33], [-4, 0.9, -42], [-4.6, 3.6, -50.6], [0, 5.9, -50.6], [4.6, 8.3, -50.6], [0, TOP + 1, -56.5], [-3.8, TOP + 0.9, -70], [3.8, TOP + 0.9, -69], [-3.8, TOP + 2.4, -81], [3.8, TOP + 0.9, -77], [3.8, TOP + 0.9, -84], [-3.8, TOP + 0.9, -89], [3.8, TOP + 0.9, -93], [-7, TOP + 0.9, -112], [7, TOP + 0.9, -112]];
    P0.forEach((p, i) => { const g = P.button(0.4, 0xffc93c); g.children[0].material = M.metal(0xffc845, 0.22); const h = new THREE.Group(); g.rotation.x = Math.PI / 2; h.add(g); compact(h, []); h.position.set(...p); this.dyn.add(h); this.coins.push({ i, o: h, p: V(...p), got: false }); });
  }

  // fyzikálny krok pohyblivých častí
  tick(dt, W) {
    this.t += dt;
    this.bridgeCol.on = W.bridge > 0.97;
    this.drawers.forEach((d, i) => { const z = -52.5 + 3.1 * W.de[i]; d.co.dz = z - d.co.z1; d.co.z1 = z; d.nt.pos.z = d.z + 3.1 * W.de[i] - 0.25; d.h.pos.set(d.x, d.y + 1.05, d.z + 3.1 * W.de[i] + 0.62); });
    this.weightCol.on = W.weight < 0.55;
    const ly = TOP - 5.4 * (1 - W.lift); this.liftCol.dy = ly - this.liftCol.y1; this.liftCol.y1 = ly; this.liftCol.y0 = ly - 0.5;
    this.fans.forEach((f, i) => { const pin = W.pin[i] > 0; if (pin) { const q = Math.PI / 2, tg = Math.round((f.a - q / 2) / q) * q + q / 2; f.sp = 0; f.a += (tg - f.a) * Math.min(1, dt * 14); } else { f.sp += (5.2 - f.sp) * Math.min(1, dt * 1.6); f.a += f.sp * dt; } });
    this.doorCol.on = W.door < 0.6;
  }
  // vizuál raz za snímku
  view(dt, W, cam) {
    const t = this.t, S = THREE.MathUtils;
    this.nails.forEach((n, i) => { n.visible = !!W.nails[i]; });
    const b = W.bridge, bo = b < 1 ? b * b : 1; this.bridge.rotation.x = -Math.PI / 2 * 0.96 * (1 - bo);
    this.drawers.forEach((d, i) => { d.g.position.z = d.z + 3.1 * W.de[i]; d.n.visible = !!W.dl[i]; d.h.obj.visible = !W.dl[i]; });
    this.weight.position.set(-3.7, TOP + W.weight * 5.2 + (W.weight > 0.05 ? Math.sin(t * 9) * 0.03 : 0), -66); this.gears.w.rotation.z = W.weight * 5;
    this.lift.position.set(-3.8, this.liftCol.y1, -81); this.gears.l.rotation.z = W.lift * 5;
    this.fans.forEach((f, i) => { f.rot.rotation.z = f.a; f.n.visible = W.pin[i] > 0; });
    this.btns.forEach((g, i) => { g.position.y += ((W.btn[i] ? TOP - 0.12 : TOP + 0.12) - g.position.y) * Math.min(1, dt * 18); g.children[0].material.emissiveIntensity = W.btn[i] ? 1.4 : 0.15 + 0.12 * Math.sin(t * 4); });
    const dr = S.smootherstep(W.door, 0, 1) * 1.9; this.halves[0].rotation.y = dr; this.halves[1].rotation.y = -dr;
    for (const c of this.coins) { c.o.visible = !c.got; c.o.rotation.y = t * 2 + c.i; c.o.position.y = c.p.y + Math.sin(t * 2.4 + c.i) * 0.12; }
    this.dust.position.set(cam.x, Math.max(0, cam.y - 4), cam.z - 14); this.dust.rotation.y = Math.sin(t * 0.07) * 0.3; this.dust.position.y += Math.sin(t * 0.3) * 0.6;
    this.rays.forEach((r, i) => { r.material.opacity = 0.075 + 0.03 * Math.sin(t * 0.5 + i * 1.7); });
    for (const h of this.targets) if (h.obj && h.id !== 'bh') h.obj.rotation.y = Math.sin(t * 2) * 0.35;
    // boss
    const B = W.boss, g = this.boss; g.root.position.set(B.x, B.y, B.z); g.root.rotation.y = B.yaw;
    const sq = B.sq || 0; g.body.scale.set(1 + sq * 0.4, 1 - sq, 1 + sq * 0.4);
    const idle = B.st === 'sleep' ? 0.04 + Math.sin(t * 1.4) * 0.03 : B.st === 'tired' ? 0 : 0.07 + Math.max(0, Math.sin(t * 9)) * 0.08;
    g.jaw.rotation.x = -(B.jaw + idle); g.spring.scale.y = 0.35 + B.jaw * 0.75; g.core.material.emissiveIntensity = B.jaw > 0.5 ? 4 + Math.sin(t * 12) * 2 : 1;
    const lid = B.st === 'sleep' || B.st === 'dead' ? 0.95 : B.st === 'tired' ? 0.25 : B.st === 'hurt' ? 0.8 : -0.32; g.lids.forEach((l) => { l.rotation.x += (lid - l.rotation.x) * Math.min(1, dt * 10); });
    g.root.updateMatrixWorld(true); g.hook.getWorldPosition(this.bossHook.pos); g.core.getWorldPosition(this.bossNail.pos);
  }
}
