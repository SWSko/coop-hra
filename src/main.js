import '@fontsource/baloo-2/latin-500.css'; import '@fontsource/baloo-2/latin-ext-500.css'; import '@fontsource/baloo-2/latin-700.css'; import '@fontsource/baloo-2/latin-ext-700.css'; import '@fontsource/baloo-2/latin-800.css'; import '@fontsource/baloo-2/latin-ext-800.css';
import './style.css';
import * as THREE from 'three';
import { TEX, bakers } from './textures.js';
import { Post } from './post.js';
import { Level, spawnFor, CHECKPOINTS, TOP, ARENA } from './level.js';
import { makeGombicka, makeDrevko, Anim, nail as nailModel } from './models.js';
import { M, FADE } from './materials.js';
import { tube } from './geo.js';
import { Body } from './physics.js';
import { Net } from './net.js';
import { initAudio, sfx, toggleSound, mood } from './audio.js';

const $ = (s) => document.querySelector(s), ui = $('#ui'), hud = $('#hud');
const Q = new URLSearchParams(location.search), TICK = 1 / 60, clamp = THREE.MathUtils.clamp, V3 = THREE.Vector3;
const NAME = { d: 'Drevko', g: 'Gombička' }, other = (c) => (c === 'd' ? 'g' : 'd');
const screen = (html) => { ui.innerHTML = html; return (s) => ui.querySelector(s); };
const esc = (s) => String(s).replace(/[^\w-]/g, '');

// ---------- Stav sveta: počíta ho hostiteľ ----------
const newWorld = () => ({ nails: [0, 0, 0], bridge: 0, de: [0, 0, 0], dl: [0, 0, 0], weight: 0, lift: 0, wdone: 0, ldone: 0, pin: [0, 0], btn: [0, 0], door: 0, open: 0, won: 0, coins: 0, time: 0,
  boss: { st: 'sleep', x: ARENA.x, y: TOP, z: ARENA.z - 3, yaw: 0, jaw: 0, hp: 3, t: 0, hops: 0, sq: 0 } });

let renderer, scene, camera, post, level, W = newWorld(), net = null, solo = false, playing = false, paused = false, me = 'g', isHost = true;
const chars = {}, waves = [], shots = [], parts = [];
let sun, shake = 0, flash = 0, stopT = 0, camYaw = 0, camPitch = 0.36, lookIdle = 9, demo = Q.has('demo');
const camP = new V3(0, 5, 14), camF = new V3();

class Char {
  constructor(who) {
    this.who = who; this.model = who === 'g' ? makeGombicka() : makeDrevko(); this.anim = new Anim(this.model); this.b = new Body(); this.cp = 0; this.dead = 0; this.rope = null; this.pull = null; this.aimT = 0; this.shotCd = 0; this.net = []; this.local = true; this.steps = 0; this.speed = 0;
    scene.add(this.model.root);
    this.vis = new V3(); this.input = { x: 0, z: 0, jump: false, held: false, act: false };
    if (who === 'g') { this.line = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8, 24, true), M.yarn(0xf04f6a)); this.line.geometry.translate(0, 0.5, 0); this.line.frustumCulled = false; this.line.castShadow = true; scene.add(this.line); this.lp = this.line.geometry.attributes.position.array.slice(); this.lineT = 0; }
    this.spawn(0);
  }
  spawn(cp) { this.cp = cp; const s = spawnFor(cp, this.who); this.b.place(s.x, s.y, s.z); this.b.yaw = Math.PI; this.b.stun = 0; this.b.inv = 1.2; this.b.grounded = false; this.rope = null; this.pull = null; }
}

const mine = () => chars[me];
const targetById = (id) => level.targets.find((t) => t.id === id);

// ---------- Udalosti medzi telefónmi ----------
function event(e, fromNet) {
  if (!fromNet) net?.send({ t: 'e', e });
  const c = chars[e.w];
  if (e.k === 'nail' && isHost) hostNail(e.id);
  else if (e.k === 'shot' && fromNet) shoot(c, e.id, false);
  else if (e.k === 'coin') { const q = level.coins[e.i]; if (q && !q.got) { q.got = true; W.coins |= 1 << e.i; burst(q.p, 0xffc845, 12, 3.4); sfx(c === mine() ? 'coin' : 'coin2'); } }
  else if (e.k === 'love') { c.anim.wave = 1.3; sfx('love'); for (let i = 0; i < 5; i++) spawnPart(new V3(c.vis.x + (Math.random() - 0.5) * 0.6, c.vis.y + 1.9, c.vis.z), new V3((Math.random() - 0.5) * 0.9, 1.6 + Math.random(), 0), 0xff6a7a, 0.28, 1.5, 'heart'); }
  else if (e.k === 'poof') { burst(new V3(e.x, e.y + 0.6, e.z), 0xfff0d8, 16, 4); sfx('poof'); }
  else if (e.k === 'wave') { addWave(e.x, e.z); } else if (e.k === 'fx') { sfx(e.s); if (e.h) { shake = Math.max(shake, e.h); } if (e.b) burst(new V3(...e.b), e.c || 0xffb04a, e.n || 24, 7); }
}
const fx = (s, h, b, c, n) => event({ k: 'fx', s, h, b, c, n });

function hostNail(id) {
  const B = W.boss, i = +id[id.length - 1];
  if (id[0] === 'c' && !W.nails[i]) W.nails[i] = 1;
  else if (id.startsWith('dn') && W.de[i] > 0.6) { W.dl[i] = 1; W.de[i] = 1; sfx('good'); net?.send({ t: 'e', e: { k: 'fx', s: 'good' } }); }
  else if (id[0] === 'f') W.pin[i] = solo ? 10 : 6;
  else if (id === 'bn' && B.st === 'tired' && B.jaw > 0.5) { B.hp--; B.st = B.hp ? 'hurt' : 'dead'; B.t = 0; fx(B.hp ? 'hit' : 'win', 0.9, [B.x, TOP + 2.2, B.z], 0xff9a3a, B.hp ? 34 : 70); stopT = 0.09; }
}

function hostTick(dt) {
  const g = chars.g, d = chars.d, pull = g.pull, near = (v, to, r) => v + clamp(to - v, -r * dt, r * dt);
  if (!W.won) W.time += dt;
  if (pull === 'bridge' && !W.bridge) W.bridge = 0.001;
  if (W.bridge > 0 && W.bridge < 1) { W.bridge = Math.min(1, W.bridge + dt * 0.95); if (W.bridge === 1) fx('thud', 0.55, [3.7, 0.2, -22.5], 0xf0d0a0, 18); }
  for (let i = 0; i < 3; i++) if (!W.dl[i]) W.de[i] = near(W.de[i], pull === 'dr' + i ? 1 : 0, pull === 'dr' + i ? 1.8 : 0.9);
  W.weight = near(W.weight, pull === 'w' ? 1 : 0, pull === 'w' ? 1.1 : 1.6); W.lift = near(W.lift, pull === 'l' ? 1 : 0, pull === 'l' ? 0.8 : 0.35);
  // závažie nespadne na Drevka
  if (pull !== 'w' && W.weight < 0.75 && Math.abs(d.b.p.z + 66) < 1.9 && d.b.p.x < -0.2) W.weight = Math.max(W.weight, 0.7);
  for (let i = 0; i < 2; i++) W.pin[i] = Math.max(0, W.pin[i] - dt);
  [d, g].forEach((c, i) => { const on = !c.dead && Math.hypot(c.b.p.x - (i ? 3.8 : -3.8), c.b.p.z + 95) < 1.45 && c.b.p.y < TOP + 0.6 ? 1 : 0; if (on && !W.btn[i]) fx('nail'); W.btn[i] = on; });
  if (W.btn[0] && W.btn[1] && !W.open) { W.open = 1; fx('good', 0.3); }
  if (W.open && W.door < 1) W.door = Math.min(1, W.door + dt * 0.55);
  bossTick(dt);
}

function bossTick(dt) {
  const B = W.boss, ps = [chars.d, chars.g].filter((c) => !c.dead); B.t += dt;
  const inA = (c) => Math.hypot(c.b.p.x - ARENA.x, c.b.p.z - ARENA.z) < ARENA.r + 1 && c.b.p.y > TOP - 1;
  B.sq += (0 - B.sq) * Math.min(1, dt * 7); const held = chars.g.pull === 'bh' && B.st === 'tired';
  B.jaw += ((held ? 0.85 : B.st === 'tired' ? 0.2 : 0) - B.jaw) * Math.min(1, dt * (held ? 2.4 : 6));
  if (B.st === 'sleep') { if (W.open && ps.length === 2 && ps.every(inA)) { B.st = 'wake'; B.t = 0; fx('creak', 0.4); } return; }
  if (B.st === 'wake') { if (B.t > 1.6) { B.st = 'wait'; B.t = 0; } return; }
  const turn = (c, k) => { const a = Math.atan2(c.b.p.x - B.x, c.b.p.z - B.z); let q = a - B.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); B.yaw += q * Math.min(1, dt * k); };
  const cand = ps.filter(inA), rage = 3 - B.hp;
  if (B.st === 'wait') {
    const c = cand.length ? cand[(B.hops + rage) % cand.length] : null; if (c) turn(c, 5);
    if (B.t > 0.95 - rage * 0.15 && c) { if (B.hops >= 3) { B.st = 'tired'; B.t = 0; B.hops = 0; fx('creak'); return; } B.st = 'hop'; B.t = 0; B.hops++; let dx = c.b.p.x - B.x, dz = c.b.p.z - B.z; const l = Math.hypot(dx, dz) || 1, m = Math.min(l, 6.5); let tx = B.x + dx / l * m, tz = B.z + dz / l * m; const r = Math.hypot(tx - ARENA.x, tz - ARENA.z); if (r > 8.5) { tx = ARENA.x + (tx - ARENA.x) / r * 8.5; tz = ARENA.z + (tz - ARENA.z) / r * 8.5; } Object.assign(B, { fx: B.x, fz: B.z, tx, tz }); fx('jump'); }
  } else if (B.st === 'hop') {
    const t = Math.min(1, B.t / 0.95); B.x = B.fx + (B.tx - B.fx) * t; B.z = B.fz + (B.tz - B.fz) * t; B.y = TOP + Math.sin(t * Math.PI) * 4;
    if (t === 1) { B.y = TOP; B.st = 'wait'; B.t = 0; B.sq = 0.4; fx('thud', 0.6); event({ k: 'wave', x: B.x, z: B.z }); }
  } else if (B.st === 'tired') { if (held) B.t -= dt * 0.75; if (B.t > (solo ? 14 : 8.5)) { B.st = 'wait'; B.t = 0; } }
  else if (B.st === 'hurt') { B.sq = Math.sin(B.t * 26) * 0.13 * (1 - B.t / 1.4); if (B.t > 1.4) { B.st = 'wait'; B.t = 0; } }
  else if (B.st === 'dead') { B.sq = Math.min(0.42, B.t * 0.5); if (B.t > 2.6 && !W.won) W.won = 1; }
}

// ---------- Efekty ----------
const PN = 260; let pIdx = 0, pMesh, hMesh; const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), ps3 = new V3(), pe = new THREE.Euler(), pc = new THREE.Color();
function initParts() {
  pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0 }), PN); pMesh.frustumCulled = false; scene.add(pMesh);
  const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-0.5, -0.5, -1.3, 0, -1.1, 0.6); h.bezierCurveTo(-0.9, 1.1, -0.2, 1, 0, 0.45); h.bezierCurveTo(0.2, 1, 0.9, 1.1, 1.1, 0.6); h.bezierCurveTo(1.3, 0, 0.5, -0.5, 0, -1);
  hMesh = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(h, { depth: 0.2, bevelSize: 0.12, bevelThickness: 0.15, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 1 }), 40); hMesh.frustumCulled = false; scene.add(hMesh);
  for (let i = 0; i < PN; i++) { parts.push({ life: 0, p: new V3(), v: new V3(), s: 0, max: 1, kind: '' }); pMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); pMesh.setColorAt(i, pc.set(0xffffff)); } for (let i = 0; i < 40; i++) { hMesh.setMatrixAt(i, pm.makeScale(0, 0, 0)); hMesh.setColorAt(i, pc.set(0xff6a7a)); }
}
function spawnPart(p, v, c, s, life, kind = '') { const i = kind === 'heart' ? pIdx++ % 40 : pIdx++ % PN, q = parts[i]; q.life = q.max = life; q.p.copy(p); q.v.copy(v); q.s = s; q.kind = kind; (kind === 'heart' ? hMesh : pMesh).setColorAt(i, pc.set(c)); }
function burst(p, c, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(); spawnPart(p, new V3(Math.cos(a) * sp * u, sp * (0.3 + Math.random() * 0.7), Math.sin(a) * sp * u), c, 0.07 + Math.random() * 0.13, 0.5 + Math.random() * 0.5); } }
function puff(p, n = 5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; spawnPart(new V3(p.x, p.y + 0.08, p.z), new V3(Math.cos(a) * 1.8, 0.7, Math.sin(a) * 1.8), 0xf3dcb8, 0.13, 0.42, 'puff'); } }
function partsTick(dt) {
  parts.forEach((q, i) => {
    const on = q.life > 0; if (on) { q.life -= dt; if (q.kind === 'puff') q.v.multiplyScalar(1 - 4 * dt); else if (q.kind !== 'heart') q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); }
    const k = on ? q.s * Math.min(1, q.life / q.max * 1.6) : 0, h = q.kind === 'heart';
    pMesh.setMatrixAt(i, pm.compose(q.p, pq.identity(), ps3.setScalar(h ? 0 : k))); if (i < 40) hMesh.setMatrixAt(i, pm.compose(q.p, pq.setFromEuler(pe.set(0, camYaw + Math.sin(q.life * 5) * 0.5, 0)), ps3.setScalar(h ? k : 0)));
  }); for (const m of [pMesh, hMesh]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
const waveMat = () => new THREE.MeshPhysicalMaterial({ color: 0xffb04a, emissive: 0xff7a1a, emissiveIntensity: 1.7, roughness: 0.5, transparent: true });
function addWave(x, z) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 10, 72), waveMat()); m.rotation.x = Math.PI / 2; m.position.set(x, TOP + 0.15, z); scene.add(m); waves.push({ m, r: 1.5, x, z, hit: {} }); }
function wavesTick(dt) {
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i], pr = w.r; w.r += 8.4 * dt; w.m.scale.set(w.r, w.r, 1 + w.r * 0.0); w.m.scale.z = 3; w.m.material.opacity = clamp((17 - w.r) / 5, 0, 1);
    for (const c of Object.values(chars)) if (c.local && !c.dead && !(solo && c !== mine()) && !w.hit[c.who]) { const d = Math.hypot(c.b.p.x - w.x, c.b.p.z - w.z); if (d < w.r + 0.35 && d > pr - 0.35 && c.b.p.y < TOP + 0.55) { w.hit[c.who] = 1; hurt(c, w.x, w.z, 8); } }
    if (w.r > 17) { scene.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); waves.splice(i, 1); } }
}
function hurt(c, x, z, f) { const b = c.b; if (b.inv > 0) return; const dx = b.p.x - x, dz = b.p.z - z, l = Math.hypot(dx, dz) || 1; b.v.set(dx / l * f, 6.5, dz / l * f); b.grounded = false; b.stun = 0.55; b.inv = 1.4; c.rope = null; if (!solo) c.pull = null; c.anim.hit(2); sfx('hit'); if (c === mine()) { shake = 0.6; flash = 1; navigator.vibrate?.(60); } burst(new V3(b.p.x, b.p.y + 0.8, b.p.z), 0xfff0d8, 10, 4); }

function shoot(c, id, own) {
  const t = targetById(id); if (!t) return; const from = c.model.hand.getWorldPosition(new V3()), m = nailModel(1.3); scene.add(m); m.position.copy(from);
  shots.push({ m, t, from, k: 0, T: Math.max(0.1, from.distanceTo(t.pos) / 48), own, id }); c.aimT = 0.4; c.shotCd = 0.35; c.anim.hit(1.2); sfx('shot'); b2yaw(c, t.pos); for (let i = 0; i < 4; i++) spawnPart(from, new V3((Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2), 0xffe2b0, 0.1, 0.3, 'puff');
}
const b2yaw = (c, p) => { c.b.yaw = Math.atan2(p.x - c.b.p.x, p.z - c.b.p.z); };
function shotsTick(dt) { for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.k = Math.min(1, s.k + dt / s.T); s.m.position.lerpVectors(s.from, s.t.pos, s.k); s.m.lookAt(s.t.pos); s.m.rotateX(-Math.PI / 2); if (s.k === 1) { scene.remove(s.m); shots.splice(i, 1); sfx('nail'); burst(s.t.pos, 0xffd890, 8, 3); if (s.own) event({ k: 'nail', id: s.id, w: 'd' }); } } }

// ---------- Mierenie a schopnosti ----------
const tmp = new V3(), tmp2 = new V3();
function bestTarget(c) {
  let best = null, bs = 1e9; const p = c.b.p, fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
  for (const t of level.targets) {
    if ((t.kind === 'nail') !== (c.who === 'd') || !t.ok(p, W)) continue;
    const dx = t.pos.x - p.x, dy = t.pos.y - p.y - 1, dz = t.pos.z - p.z, d = Math.hypot(dx, dy, dz); if (d > t.range) continue;
    const l = Math.hypot(dx, dz) || 1, dot = (dx * fx + dz * fz) / l; if (dot < (t.id[0] === 'b' ? -1 : -0.35)) continue;
    const s = d + (1 - dot) * 7; if (s < bs) { bs = s; best = t; }
  } return best;
}
function abilities(c, dt) {
  const i = c.input, b = c.b, press = i.act && !c.wasAct; c.wasAct = i.act; c.shotCd -= dt; c.aimT -= dt; c.tg = !c.dead && !c.rope && !c.pull ? bestTarget(c) : null;
  if (c.who === 'd') { if (press && c.shotCd <= 0 && !b.stun && !c.dead) { if (c.tg) { event({ k: 'shot', w: 'd', id: c.tg.id }); shoot(c, c.tg.id, true); } else sfx('no'); } return; }
  if (press && !c.dead && !b.stun) { const t = c.tg; if (!t) sfx('no'); else { c.lineT = 0; sfx('thread'); if (t.kind === 'swing') { c.rope = { id: t.id, x: t.pos.x, y: t.pos.y, z: t.pos.z, len: Math.hypot(t.pos.x - b.p.x, t.pos.y - b.p.y - 1.1, t.pos.z - b.p.z) }; b.grounded = false; if (Math.hypot(b.v.x, b.v.z) < 4) { const l = Math.hypot(t.pos.x - b.p.x, t.pos.z - b.p.z) || 1; b.v.x += (t.pos.x - b.p.x) / l * 3; b.v.z += (t.pos.z - b.p.z) / l * 3; } } else { c.pull = t.id; b2yaw(c, t.pos); } } }
  if (!i.act && !(solo && c !== mine())) { if (c.rope) { c.rope = null; b.v.y = Math.max(b.v.y, 0) * 0.7 + 6.4; b.air = 1; sfx('release'); c.anim.spin = 1; } if (c.pull) { c.pull = null; sfx('release'); } }
  if (c.pull) { const t = targetById(c.pull); const gone = !t || (c.pull === 'bridge' && W.bridge >= 1) || (c.pull.startsWith('dr') && W.dl[+c.pull[2]]) || (c.pull === 'bh' && W.boss.st !== 'tired') || t.pos.distanceTo(b.p) > t.range + 4; if (gone) c.pull = null; }
}

function charTick(c, dt) {
  if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { c.dead = 0; c.spawn(c.cp); puff(c.b.p, 10); sfx('land'); } return; }
  const b = c.b, p = b.p, i = c.input; if (c.pull && solo && c !== mine()) { i.x = i.z = 0; }
  abilities(c, dt);
  const sl = c.pull ? 0.55 : 1; b.step(dt, { x: i.x * sl, z: i.z * sl, jump: i.jump, held: i.held }, level.cols, c.rope, c.who); i.jump = false;
  if (b.jumped) { sfx(b.jumped === 2 ? 'jump2' : 'jump'); c.anim.hit(-3.2); puff(p, 4); if (b.jumped === 2) c.anim.spin = 1; }
  if (b.landed) { sfx('land'); c.anim.hit(Math.min(5, b.landed * 0.32)); puff(p, 6); }
  const hs = Math.hypot(b.v.x - 0, b.v.z); if (Math.hypot(i.x, i.z) > 0.1 && c.aimT <= 0 && !c.pull) turnTo(b, Math.atan2(i.x, i.z), dt * 14); else if (c.pull) { const t = targetById(c.pull); if (t) turnTo(b, Math.atan2(t.pos.x - p.x, t.pos.z - p.z), dt * 12); }
  if (b.grounded && hs > 2) { c.steps += hs * dt; if (c.steps > 1.75) { c.steps = 0; if (c === mine()) sfx('step'); } }
  // nebezpečenstvá
  if (p.x > -0.1 && !(solo && c !== mine())) level.fans.forEach((f, k) => { if (Math.abs(p.z - f.z) < 0.75 && (W.pin[k] <= 0)) hurt(c, p.x, b.q.z > f.z ? p.z - 1 : p.z + 1, 9); });
  const B = W.boss; if (B.st !== 'dead' && B.st !== 'sleep' && !(solo && c !== mine())) { const d = Math.hypot(p.x - B.x, p.z - B.z); if (d < 2.5 && p.y < B.y + 2.6 && p.y > B.y - 1) hurt(c, B.x, B.z, B.st === 'tired' ? 5 : 9); } else if (B.st === 'sleep' || B.st === 'dead') { const dx = p.x - B.x, dz = p.z - B.z, d = Math.hypot(dx, dz); if (d < 2.6 && p.y < TOP + 2.5 && p.y > TOP - 1) { p.x = B.x + dx / d * 2.6; p.z = B.z + dz / d * 2.6; } }
  for (const q of level.coins) if (!q.got && Math.hypot(q.p.x - p.x, q.p.y - p.y - 0.8, q.p.z - p.z) < 1.35) event({ k: 'coin', i: q.i, w: c.who });
  if (b.grounded) for (let k = c.cp + 1; k < CHECKPOINTS.length; k++) if (p.z < CHECKPOINTS[k][2] + 1.5 && p.y > CHECKPOINTS[k][1] - 0.4) c.cp = k;
  if (p.y < (p.z < -54 ? 2.5 : -7)) { event({ k: 'poof', x: p.x, y: p.y, z: p.z }); c.dead = 1.1; c.rope = null; c.pull = null; }
}
function turnTo(b, a, k) { const q = Math.atan2(Math.sin(a - b.yaw), Math.cos(a - b.yaw)); b.yaw += q * Math.min(1, k); }

function tick(dt) {
  window.__bot?.(); // len automatické testy
  if (isHost) hostTick(dt); else { const T = W.target; if (T) { const k = Math.min(1, dt * 14); for (const q of ['weight', 'lift', 'bridge', 'door']) W[q] += clamp(T[q] - W[q], -dt * 3, dt * 3); T.de.forEach((v, i) => { W.de[i] += clamp(v - W.de[i], -dt * 3, dt * 3); }); const B = W.boss, S = T.boss; for (const q of ['x', 'y', 'z', 'jaw', 'sq']) B[q] += (S[q] - B[q]) * k; turnBoss(B, S, k); } for (let i = 0; i < 2; i++) W.pin[i] = Math.max(0, W.pin[i] - dt); }
  level.tick(dt, W); for (const c of Object.values(chars)) if (c.local) charTick(c, dt); wavesTick(dt); shotsTick(dt);
}
const turnBoss = (B, S, k) => { B.yaw += Math.atan2(Math.sin(S.yaw - B.yaw), Math.cos(S.yaw - B.yaw)) * k; };

// ---------- Sieť ----------
const r2 = (x) => Math.round(x * 100) / 100; let sendT = 0, wT = 0;
function netSend(dt) {
  if (!net?.open) return; sendT += dt; wT += dt; const c = mine(), b = c.b;
  if (sendT > 0.045) { sendT = 0; net.send({ t: 'p', p: [r2(b.p.x), r2(b.p.y), r2(b.p.z)], v: [r2(Math.hypot(b.v.x, b.v.z)), r2(b.v.y)], y: r2(b.yaw), g: b.grounded ? 1 : 0, r: c.rope?.id || null, u: c.pull, d: c.dead > 0 ? 1 : 0 }); }
  if (isHost && wT > 0.066) { wT = 0; const B = W.boss; net.send({ t: 'w', w: { ...W, target: undefined, boss: { st: B.st, x: r2(B.x), y: r2(B.y), z: r2(B.z), yaw: r2(B.yaw), jaw: r2(B.jaw), sq: r2(B.sq), hp: B.hp } } }); }
}
function onData(m) {
  if (m.t === 'hello') { if (!isHost) { me = m.you === 'd' ? 'd' : 'g'; begin(false, m.cp | 0); } return; }
 
  if (!chars.g) return; const c = chars[other(me)];
  if (m.t === 'p' && Array.isArray(m.p)) { c.net.push({ at: performance.now(), ...m }); if (c.net.length > 30) c.net.shift(); const was = c.pull; c.pull = m.u; c.rope = m.r ? targetById(m.r)?.pos : null; if (m.u && m.u !== was || m.r && !c.wasR) { c.lineT = 0; } c.wasR = m.r; c.dead = m.d; c.b.p.set(...m.p); c.b.grounded = !!m.g; }
  else if (m.t === 'w' && !isHost) { const T = m.w; W.target = T; for (const q of ['nails', 'dl', 'btn', 'open', 'won', 'time']) W[q] = T[q]; T.pin.forEach((v, i) => { if (Math.abs(v - W.pin[i]) > 0.3) W.pin[i] = v; }); W.boss.st = T.boss.st; W.boss.hp = T.boss.hp; for (const q of level.coins) if (T.coins >> q.i & 1) q.got = true; W.coins |= T.coins; }
  else if (m.t === 'e' && m.e) event(m.e, true);
}
function interp(c) {
  const L = c.net; if (!L.length) { c.vis.copy(c.b.p); return; } const at = performance.now() - 110; let i = L.length - 1; while (i > 0 && L[i].at > at) i--; const a = L[i], b = L[i + 1] || a, k = b === a ? 0 : clamp((at - a.at) / (b.at - a.at), 0, 1);
  if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) > 5) c.vis.set(...b.p); else c.vis.set(a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k, a.p[2] + (b.p[2] - a.p[2]) * k);
  c.speed = a.v[0]; c.vy = a.v[1]; c.gr = a.g; c.b.yaw += Math.atan2(Math.sin(b.y - c.b.yaw), Math.cos(b.y - c.b.yaw)) * 0.35;
}

// ---------- Vstup ----------
const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 }; const press = { jump: false, held: false, act: false };
function initInput() {
  const st = $('#stick'), kn = $('#stick i');
  hud.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; if (e.clientX < innerWidth * 0.45 && stick.id === null) { stick.id = e.pointerId; stick.ox = clamp(e.clientX, 75, innerWidth); stick.oy = clamp(e.clientY, 75, innerHeight - 70); st.style.left = stick.ox + 'px'; st.style.top = stick.oy + 'px'; st.classList.add('on'); mv(e); } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; } });
  const mv = (e) => { if (e.pointerId === stick.id) { let x = (e.clientX - stick.ox) / 52, y = (e.clientY - stick.oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } kn.style.transform = `translate(${x * 40}px,${y * 40}px)`; const q = l < 0.14 ? 0 : 1; stick.x = x * q; stick.y = y * q; } else if (e.pointerId === look.id) { camYaw -= (e.clientX - look.x) * 0.0062; camPitch = clamp(camPitch + (e.clientY - look.y) * 0.004, 0.05, 0.95); look.x = e.clientX; look.y = e.clientY; lookIdle = 0; } };
  const up = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; st.classList.remove('on'); st.style.left = st.style.top = kn.style.transform = ''; } if (e.pointerId === look.id) look.id = null; };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const btn = (s, dn, u) => { const b = $(s); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); dn(); }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { b.classList.remove('on'); u?.(); }); };
  btn('#bJump', () => { press.jump = press.held = true; }, () => { press.held = false; }); btn('#bAct', () => { press.act = true; }, () => { press.act = false; }); btn('#bLove', () => event({ k: 'love', w: me })); btn('#bSwap', swap); $('#bMenu').addEventListener('click', pauseMenu);
  addEventListener('keydown', (e) => { if (e.repeat || !playing || e.target.tagName === 'INPUT') return; keys[e.code] = 1; if (e.code === 'Space') { press.jump = press.held = true; e.preventDefault(); } if (e.code === 'KeyE') press.act = true; if (e.code === 'KeyQ' && solo) swap(); if (e.code === 'KeyF') event({ k: 'love', w: me }); if (e.code === 'Escape') pauseMenu(); });
  addEventListener('keyup', (e) => { keys[e.code] = 0; if (e.code === 'Space') press.held = false; if (e.code === 'KeyE') press.act = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; press.act = press.held = false; });
  document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());
}
function readInput() {
  const i = mine().input; let x = stick.x + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0), y = stick.y + (keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  if (bot || window.__bot) return; const s = Math.sin(camYaw), c = Math.cos(camYaw); i.x = x * c + y * s; i.z = -x * s + y * c; if (press.jump) { i.jump = true; press.jump = false; } i.held = press.held; i.act = press.act;
}
let bot = false;
function swap() { const o = mine(); o.input.x = o.input.z = 0; o.input.act = false; o.input.held = false; me = other(me); mine().wasAct = press.act; hudChar(); camYaw *= 0.5; sfx('love'); mine().anim.wave = 0.7; }

// ---------- Kamera ----------
function camTick(dt, snap) {
  const c = mine(), p = c.vis; lookIdle += dt; const B = W.boss, fight = p.z < -98 && B.st !== 'sleep' && B.st !== 'dead';
  if (lookIdle > (fight ? 0.6 : 2.2)) { let want = 0; if (fight) want = Math.atan2(p.x - B.x, p.z - B.z); const mv = Math.hypot(c.input.x, c.input.z) > 0.2 || fight; if (mv) camYaw += Math.atan2(Math.sin(want - camYaw), Math.cos(want - camYaw)) * Math.min(1, dt * (fight ? 1.8 : 0.9)); camPitch += ((fight ? 0.42 : 0.36) - camPitch) * Math.min(1, dt * 0.8); }
  const wide = c.rope ? 1.5 : fight ? 2.6 : p.z < -61 && p.z > -93 ? 1.6 : 0, dist = 8.2 + wide, k = snap ? 1 : 1 - Math.exp(-dt * 9), ky = snap ? 1 : 1 - Math.exp(-dt * 5);
  const lx = p.x + c.b.v.x * 0.06 - Math.sin(camYaw) * 1.2, lz = p.z - Math.cos(camYaw) * 1.6; camF.x += (lx - camF.x) * k; camF.z += (lz - camF.z) * k; camF.y += (Math.max(p.y, p.z < -54 ? 5 : -3) + 1.55 - camF.y) * ky;
  const cp = Math.cos(camPitch); camP.set(camF.x + Math.sin(camYaw) * dist * cp, camF.y + Math.sin(camPitch) * dist, camF.z + Math.cos(camYaw) * dist * cp);
  if (camP.z > -51.5 && p.y < 8 && camP.z < -50) camP.z = -51.5; if (camP.x < -4.6 && camP.z < -18 && camP.z > -42) camP.x = -4.6;
  camera.position.copy(camP); shake = Math.max(0, shake - dt * 1.6); const s = shake * shake * 0.45, t = performance.now() / 33; camera.position.x += Math.sin(t * 1.7) * s; camera.position.y += Math.sin(t * 2.3) * s; camera.lookAt(camF.x, camF.y + 0.25, camF.z);
}

// ---------- HUD ----------
const ICON = { d: '<svg viewBox="0 0 24 24"><path d="M4 4l5.500 1.500L6 9zM8 8l12 12"/><path d="M15 4v3M20 9h-3M18.500 5.500l-2 2"/></svg>', g: '<svg viewBox="0 0 24 24"><path d="M8 4h9M8 20h9M9 4v16M16 4v16M9 9l7-2M9 13l7-2M9 17l7-2M16 17c4 0 3-6 6-6"/></svg>' };
function hudChar() { const b = $('#bAct'); b.className = me; b.innerHTML = ICON[me]; $('#mate').className = other(me); lastHint = ''; }
let lastHint = '', hintT = 0, hintAge = 0;
function hintText() {
  const p = mine().b.p, g = me === 'g', B = W.boss;
  if (W.won) return ''; if (p.z > -17) return W.time < 9 ? (touch ? 'Ľavou stranou chodíš, pravou otáčaš pohľad. Skočiť môžeš aj dvakrát.' : 'WASD pohyb, medzerník skok (aj dvakrát), E schopnosť') : '';
  if (p.z > -37) { if (g) return !W.nails[0] ? 'Drevko ti na korkovú tabuľu zatĺka klince' : 'Podrž niť na klinci, rozhojdaj sa a pusti. Potom sa chyť ďalšieho'; return W.nails.some((n) => !n) ? 'Zatlč klince do terčov na korku, Gombička sa na nich zhojdne' : !W.bridge ? 'Gombička ti z druhej strany spustí most' : ''; }
  if (p.z > -53 && p.y < 9) { if (!W.bridge) return g ? 'Potiahni niťou zlaté oko a spusti Drevkovi most' : ''; if (W.dl.every(Boolean)) return 'Vylezte po zásuvkách hore'; return g ? 'Podrž niť na oku zásuvky, kým ju Drevko nepribije' : 'Keď Gombička vytiahne zásuvku, pribi ju do terča'; }
  if (p.z > -61) return g ? 'Tvoja je pravá, červená brána' : 'Tvoja je ľavá, modrá brána'; if (p.z > -93) return g ? 'Podrž niť na oku a pomôž Drevkovi prejsť. Vrtuľu ti zastaví on' : 'Klincom zastav vrtuľu, aby Gombička prešla. Ona ti zdvihne prekážky';
  if (p.z > -98) return W.open ? '' : 'Postavte sa naraz každý na svoje tlačidlo'; if (B.st === 'sleep') return 'Cvakoš spí. Vojdite k nemu obaja'; if (B.st === 'tired') return g ? 'Unavil sa! Podrž niť na oku a otvor mu čeľusť' : B.jaw > 0.6 ? 'Teraz! Klinec do svietiacej pružiny' : 'Počkaj, kým mu Gombička otvorí čeľusť'; if (B.st !== 'dead' && B.hp === 3) return 'Preskakujte vlny, kým sa neunaví'; return '';
}
function hudTick(dt) {
  const n = level.coins.reduce((s, c) => s + c.got, 0); $('#coins b').textContent = `${n} / ${level.coins.length}`;
  hintT -= dt; if (hintT <= 0) { hintT = 0.3; const h = hintText(); if (h === lastHint) { hintAge += 0.3; if (hintAge > 7) $('#hint').classList.remove('on'); } else { lastHint = h; hintAge = 0; const e = $('#hint'); e.classList.toggle('on', !!h); if (h) e.textContent = h; } }
  const c = mine(), t = c.pull ? targetById(c.pull) : c.tg, r = $('#ret'); $('#bAct').classList.toggle('idle', !c.tg && !c.pull && !c.rope); if (t) { tmp.copy(t.pos).project(camera); r.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`; r.classList.toggle('on', tmp.z < 1); const pr = t.id === 'w' ? W.weight : t.id === 'l' ? W.lift : t.id === 'bh' ? W.boss.jaw / 0.85 : t.id.startsWith('dr') ? W.de[+t.id[2]] : 0; r.querySelector('.p').style.strokeDashoffset = 163.4 * (1 - (c.pull ? clamp(pr, 0, 1) : 0)); } else r.classList.remove('on');
  const o = chars[other(me)], m = $('#mate'); tmp.copy(o.vis).setY(o.vis.y + 2.35).project(camera); const beh = tmp.z > 1; if (beh) tmp.multiplyScalar(-1); const off = beh || Math.abs(tmp.x) > 0.93 || Math.abs(tmp.y) > 0.9; if (off) { const k = Math.max(Math.abs(tmp.x) / 0.9, Math.abs(tmp.y) / 0.82, 0.01); tmp.x /= k; tmp.y /= k; } m.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`; m.style.opacity = off ? 1 : 0;
  const B = W.boss, bb = $('#bossbar'), on = B.st !== 'sleep' && B.st !== 'dead' && c.b.p.z < -97; bb.hidden = !on; if (on) bb.querySelectorAll('i').forEach((q, i) => q.classList.toggle('x', i >= B.hp)); mood.boss = on;
  $('#net').textContent = solo || !net ? '' : net.open ? '' : 'Čakám na spoluhráča';
}

// ---------- Kreslenie ----------
const up = new V3(0, 1, 0), hp = new V3(), tp = new V3(), dirv = new V3(), qt = new THREE.Quaternion();
function drawLine(c, dt) {
  const L = c.line, t = c.rope || (c.pull && targetById(c.pull)?.pos); L.visible = !!t && !c.dead; if (!L.visible) return; c.lineT = Math.min(1, c.lineT + dt * 7);
  c.model.hand.getWorldPosition(hp); tp.set(t.x, t.y, t.z); tp.lerpVectors(hp, tp, c.lineT); const len = hp.distanceTo(tp) || 0.01; L.position.copy(hp); L.quaternion.setFromUnitVectors(up, dirv.subVectors(tp, hp).normalize());
  const a = L.geometry.attributes.position, wob = (1 - c.lineT) * 0.5 + 0.02, T = performance.now() / 60; for (let i = 0; i < a.count; i++) { const y = c.lp[i * 3 + 1], s = Math.sin(y * Math.PI); a.setXYZ(i, c.lp[i * 3] + Math.sin(y * 12 + T) * wob * s, y * len, c.lp[i * 3 + 2] + Math.cos(y * 11 + T) * wob * s); } a.needsUpdate = true;
}
function drawChar(c, dt, al) {
  const m = c.model.root, b = c.b; if (c.local) { c.vis.lerpVectors(b.q, b.p, al); if (b.q.distanceToSquared(b.p) > 9) c.vis.copy(b.p); c.speed = Math.hypot(b.v.x - (b.ground?.dx || 0), b.v.z); c.vy = b.v.y; c.gr = b.grounded; } else interp(c);
  m.visible = !c.dead && !(b.inv > 0 && b.stun <= 0 && b.inv < 1.3 && Math.floor(b.inv * 14) % 2 === 0 && c.local && playing); m.position.copy(c.vis); m.rotation.y = b.yaw; const pt = c.pull && targetById(c.pull)?.pos;
  c.anim.update(dt, { speed: c.speed, vy: c.vy || 0, grounded: !!c.gr, aim: c.aimT > 0 || !!c.pull || !!c.rope, swing: !!c.rope, lean: clamp((c.vy || 0) * 0.05, -0.6, 0.6), pitch: pt ? Math.atan2(pt.y - c.vis.y - 1, Math.hypot(pt.x - c.vis.x, pt.z - c.vis.z)) : c.aimT > 0 ? 0.5 : 0 }); if (c.aimT > 0 && !c.local) c.aimT -= dt; m.updateMatrixWorld(true); if (c.line) drawLine(c, dt);
}
let acc = 0, last = 0, T = 0, fpsA = 0, fpsN = 0, scale = 1, cool = 3; const showcase = { yaw: 0 };
function frame(now) {
  const real = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; T += real; stopT = Math.max(0, stopT - real); const run = (playing || demo) && !(paused && solo), dt = run && !stopT ? real : 0;
  if (playing) readInput(); if (!bot) { acc += dt; let n = 0; while (acc >= TICK && n++ < 6) { tick(TICK); acc -= TICK; } if (n >= 6) acc = 0; }
  render(real, bot ? 1 : acc / TICK); if (playing) { netSend(real); if (W.won && !wonShown) win(); }
  // prispôsobenie rozlíšenia výkonu telefónu
  if (real < 0.09 && !document.hidden && !Q.has('hq')) { fpsA += real; if (++fpsN >= 50) { const ms = fpsA / fpsN * 1000; fpsA = fpsN = 0; if (--cool < 0) { if (ms > 23 && scale > 0.5) { scale = Math.max(0.5, scale - (ms > 34 ? 0.2 : 0.1)); if (scale < 0.72) post.ao = false; resize(); cool = 2; } } } }
}
function render(dt, al) {
  for (const c of Object.values(chars)) drawChar(c, dt, al); partsTick(dt); flash = Math.max(0, flash - dt * 2.4);
  let focus = 8.5; if (playing) { camTick(dt); focus = camera.position.distanceTo(mine().vis); FADE.uFade.value.set(focus - 1.5, mine().vis.y + 0.35, camera.aspect, post.h); hudTick(dt); } else { showcase.yaw = Math.sin(T * 0.13) * 0.22; const a = showcase.yaw + 0.12; camera.position.set(-1.3 + Math.sin(a) * 5.2, 1.75, 0.2 + Math.cos(a) * 5.2); camera.lookAt(-1.35, 1.35, 0.1); focus = 4.6; }
  const f = playing ? mine().vis : tmp2.set(0, 0, 0); if (playing || !sun.userData.set) { const s = 3; sun.target.position.set(Math.round(f.x / s) * s, Math.round(Math.max(f.y, 0) / s) * s, Math.round((f.z - 5) / s) * s); sun.position.copy(sun.target.position).add(tmp2.set(21, 25, 7)); sun.userData.set = 1; }
  level.view(dt, W, camera.position); post.render(scene, camera, focus, T, flash);
}
function resize() { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), cap = Math.sqrt(1.9e6 / (w * h * dpr * dpr)), k = dpr * Math.min(1, cap) * scale; renderer.setPixelRatio(k); renderer.setSize(w, h, false); post.setSize(Math.floor(w * k), Math.floor(h * k)); camera.aspect = w / h; camera.fov = w / h > 1.9 ? 46 : 50; camera.updateProjectionMatrix(); }

// ---------- Obrazovky ----------
const touch = matchMedia('(pointer:coarse)').matches; let wonShown = false, wake;
async function goFull() { initAudio(); if (!touch) return; try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await window.screen.orientation?.lock?.('landscape'); } catch {} try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', async () => { if (!document.hidden && playing) try { wake = await navigator.wakeLock?.request('screen'); } catch {} });
// Inštalácia na plochu (Android Chrome ju ponúkne sám, iPhone má len návod v Zdieľať)
let installEv = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEv = e; const b = $('#inst'); if (b) b.hidden = false; });
addEventListener('appinstalled', () => { installEv = null; const b = $('#inst'); if (b) { b.hidden = false; b.disabled = true; b.textContent = 'Nainštalované'; } });
function title() {
  const s = screen(`<div class="scr title"><div><h1>Gombička<br>a Drevko</h1><p class="sub">Dve hračky zabudnuté v dielni. Domov sa dostanú len spolu.</p><button class="btn main" id="a">Vytvoriť hru</button><button class="btn" id="b">Pripojiť sa kódom</button><div class="row"><button class="btn txt" id="solo">Vyskúšať sám</button><button class="btn txt" id="inst" hidden>Inštalovať</button></div></div></div>`);
  s('#a').onclick = () => { goFull(); pick(false); }; s('#b').onclick = () => { goFull(); joinScreen(); }; s('#solo').onclick = () => { goFull(); pick(true); }; s('#inst').hidden = !installEv; s('#inst').onclick = async () => { const e = installEv; if (!e) return; installEv = null; e.prompt(); const r = await e.userChoice; const b = $('#inst'); if (b) { if (r.outcome === 'accepted') b.textContent = 'Inštaluje sa…'; else b.hidden = true; } };
}
function pick(sl) {
  const s = screen(`<div class="scr pop"><div class="card"><h2>Za koho hráš?</h2><div class="who"><button class="g"><b>Gombička</b><span>Hádže niť, hojdá sa a priťahuje veci</span></button><button class="d"><b>Drevko</b><span>Strieľa klince a pribíja, čo sa hýbe</span></button></div>${sl ? '<p>Postavičky budeš prepínať tlačidlom so šípkami.</p>' : ''}<button class="btn txt" id="x">Späť</button></div></div>`);
  const go = (w) => { me = w; if (sl) { solo = true; isHost = true; begin(true, 0); } else hostScreen(); }; s('.g').onclick = () => go('g'); s('.d').onclick = () => go('d'); s('#x').onclick = title;
}
const ERR = { 'peer-unavailable': 'Hra s týmto kódom sa nenašla. Skontroluj kód, skúšam to znova.', network: 'Nejde internet. Skontroluj pripojenie.', full: 'V tejto hre už sú dvaja hráči.', 'browser-incompatible': 'Tento prehliadač nepodporuje spojenie. Skús Chrome alebo Safari.' };
function hostScreen() {
  isHost = true; net = new Net(); const s = screen(`<div class="scr pop"><div class="card"><h2>Kód hry</h2><div class="code">·····</div><p id="st">Pripravujem hru</p><button class="btn main" id="sh" hidden>Poslať pozvánku</button><button class="btn txt" id="x">Zrušiť</button></div></div>`);
  net.on.ready = (c) => { if (playing) return; s('.code').textContent = c; s('#st').textContent = `Hráš za ${me === 'g' ? 'Gombičku' : 'Drevka'}. Na druhom telefóne zvoľte Pripojiť sa kódom.`; const u = new URL(location.href); u.search = '?hra=' + c; s('#sh').hidden = false; s('#sh').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Gombička a Drevko', url: u.href }); else { await navigator.clipboard.writeText(u.href); s('#sh').textContent = 'Odkaz skopírovaný'; } } catch {} }; };
  net.on.error = (t) => { const e = s('#st'); if (e && ERR[t]) e.textContent = ERR[t]; }; net.on.open = () => { net.send({ t: 'hello', you: other(me), cp: chars[other(me)]?.cp || 0 }); if (!playing) begin(true, 0); }; net.on.data = onData; net.on.lost = () => { chars[other(me)].pull = null; }; net.host(); s('#x').onclick = () => { net.close(); net = null; title(); };
}
function joinScreen(code = '', err = '') {
  const s = screen(`<div class="scr pop"><div class="card"><h2>Zadaj kód hry</h2><p class="err">${err}</p><input maxlength="5" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Kód hry" value="${esc(code)}"><button class="btn main" id="ok">Pripojiť sa</button><button class="btn txt" id="x">Späť</button></div></div>`);
  s('#x').onclick = title; const go = () => { goFull(); const c = s('input').value.trim(); if (c.length !== 5) { s('.err').textContent = 'Kód má 5 znakov.'; return; } connect(c); }; s('#ok').onclick = go; s('input').onkeydown = (e) => { if (e.key === 'Enter') go(); };
}
function connect(code) {
  isHost = false; net = new Net(); const s = screen(`<div class="scr pop"><div class="card"><h2>Pripájam sa</h2><p id="st">Hľadám hru ${esc(code).toUpperCase()}</p><button class="btn txt" id="x">Zrušiť</button></div></div>`);
  net.on.error = (t) => { const e = s('#st'); if (e && ERR[t]) e.textContent = ERR[t]; }; net.on.data = onData; net.on.lost = () => {}; net.join(code); s('#x').onclick = () => { net.close(); net = null; title(); };
}
function begin(host, cp) {
  const again = playing; isHost = host; if (!again) { ui.innerHTML = ''; hud.hidden = false; $('#bSwap').hidden = !solo; $('#rot').classList.add('need'); playing = true; hudChar(); for (const c of Object.values(chars)) c.spawn(cp); camYaw = 0; }
  for (const c of Object.values(chars)) c.local = solo || c.who === me; if (!again) { chars[me].vis.copy(chars[me].b.p); camF.copy(chars[me].b.p); }
}
function pauseMenu() {
  if (paused || !playing) return; paused = true; const s = screen(`<div class="scr pop"><div class="card"><h2>Pauza</h2>${solo ? '' : `<p>Kód hry: <b>${esc(net?.code || '')}</b></p>`}<button class="btn main" id="a">Hrať ďalej</button><button class="btn" id="m">Zvuk zapnúť alebo vypnúť</button><button class="btn txt" id="q">Ukončiť hru</button></div></div>`);
  s('#a').onclick = () => { paused = false; ui.innerHTML = ''; }; s('#m').onclick = () => { s('#m').textContent = toggleSound() ? 'Zvuk je zapnutý' : 'Zvuk je vypnutý'; }; s('#q').onclick = () => { net?.close(); location.href = location.pathname; };
}
function win() {
  wonShown = true; let n = 0; const iv = setInterval(() => { const p = mine().vis; for (let i = 0; i < 3; i++) burst(new V3(p.x + (Math.random() - 0.5) * 9, p.y + 3 + Math.random() * 3, p.z - 3 - Math.random() * 5), [0xffc845, 0xd8404a, 0x46b3a5, 0xffffff][n % 4], 14, 6); if (++n > 16) clearInterval(iv); }, 260);
  setTimeout(() => { const t = Math.round(W.time), c = level.coins.reduce((s, q) => s + q.got, 0), k = Math.floor(t / 60); const s = screen(`<div class="scr pop" style="background:none;align-items:flex-end"><div class="card"><h2>Dielňa je za vami!</h2><p>Cvakoš zaspal a cesta do záhrady je voľná.<br><b>${c} z ${level.coins.length} zlatých gombíkov, čas ${k}:${String(t % 60).padStart(2, '0')}</b></p>${isHost ? '<button class="btn main" id="a">Hrať znova</button>' : '<p>Novú hru spustí hostiteľ.</p>'}<button class="btn txt" id="q">Do menu</button></div></div>`);
    if (isHost) s('#a').onclick = () => { if (solo) location.reload(); else restart(); }; s('#q').onclick = () => { net?.close(); location.href = location.pathname; }; }, 2600);
}
function restart() { W = newWorld(); resetLocal(); net.send({ t: 'e', e: { k: 'fx', s: 'good' } }); net.send({ t: 'restart' }); }
function resetLocal() { W = newWorld(); wonShown = false; ui.innerHTML = ''; for (const c of level.coins) c.got = false; for (const c of Object.values(chars)) { c.net.length = 0; c.spawn(0); } }

// ---------- Štart ----------
async function boot() {
  const s = screen('<div class="scr pop"><p class="sub" style="font-size:20px">Zapaľujem svetlá v dielni…</p></div>'); const tickUi = () => new Promise((r) => setTimeout(r, 0));
  try { await Promise.all(['500', '700', '800'].map((w) => document.fonts.load(w + ' 20px "Baloo 2"', 'Aáľščťž'))); } catch {} const t0 = performance.now(); for (const k of Object.keys(bakers)) { TEX[k] = bakers[k](); await tickUi(); }
  renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x9a6a52); scene.fog = new THREE.Fog(0xc98a68, 38, 260); camera = new THREE.PerspectiveCamera(50, 1, 0.3, 420); post = new Post(renderer); if (Q.has('noao')) post.ao = false;
  // teplé prostredie pre odrazy a mäkké svetlo
  const env = new THREE.Scene(), eb = (c, i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); env.add(m); };
  eb(0x8d6a5c, 0.75, 40, 24, 40, 0, 4, 0); eb(0xffc88a, 11, 0.5, 9, 12, 18, 9, 2); eb(0xffa870, 6, 14, 9, 0.5, 0, 9, -18); eb(0xa8c4e8, 2.6, 0.5, 9, 14, -18, 9, 2); eb(0xfff0dc, 2.6, 12, 0.5, 12, 0, 15, 4); eb(0x6b4028, 0.6, 38, 0.5, 38, 0, -7, 0);
  const pg = new THREE.PMREMGenerator(renderer); scene.environment = pg.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.74; pg.dispose();
  sun = new THREE.DirectionalLight(0xffcb98, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 75 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.6; scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x8fb4e8, 0.75); rim.position.set(-12, 9, -16); scene.add(rim, new THREE.HemisphereLight(0xffe0c0, 0x7a4c3c, 0.5));
  const t1 = performance.now(); await tickUi(); level = new Level(scene); await tickUi(); initParts(); chars.d = new Char('d'); chars.g = new Char('g');
  chars.g.b.place(0.95, 0, 0); chars.d.b.place(-0.55, 0, -0.1); chars.g.b.yaw = -0.12; chars.d.b.yaw = 0.12; for (const c of Object.values(chars)) c.b.grounded = true;
  if (Q.has('test')) console.log('boot', Math.round(t1 - t0), Math.round(performance.now() - t1)); initInput(); resize(); addEventListener('resize', resize);
  // skompilovať všetky shadery vopred, aj pre objekty, ktoré sa objavia až neskôr
  const hid = []; scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } }); addWave(0, 0); const cull = []; scene.traverse((o) => { if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } });
  renderer.setRenderTarget(post.main); await renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await post.warm(); await tickUi();
  camera.position.set(0, 3, 10); level.view(0, W, camera.position); post.render(scene, camera, 9, 0, 0); await tickUi();
  hid.forEach((o) => { o.visible = false; }); cull.forEach((o) => { o.frustumCulled = true; }); const w0 = waves.pop(); scene.remove(w0.m); if (Q.has('test')) console.log('boot programs', renderer.info.programs.length);
  last = performance.now(); renderer.setAnimationLoop(frame); setInterval(() => { if (!playing) chars[Math.random() < 0.5 ? 'g' : 'd'].anim.wave = 1.2; }, 3800);
  if (Q.has('test')) console.log('boot title at', Math.round(performance.now())); ui.innerHTML = ''; const code = Q.get('hra'); if (code) joinScreen(code); else title();
  if (Q.has('test')) window.__g = { get W() { return W; }, chars, level, renderer, tick, render, get me() { return me; }, set me(v) { me = v; hudChar(); }, set bot(v) { bot = v; }, get net() { return net; }, get playing() { return playing; }, set solo(v) { solo = v; }, set camYaw(v) { camYaw = v; }, get scale() { return scale; }, waves, post, scene, camera, sun, camSnap: () => camTick(0.016, true), hurt, set me2(v) { me = v; } };
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
Net.prototype.emit = function (k, ...a) { if (k === 'data' && a[0].t === 'restart') { resetLocal(); return; } this.on[k]?.(...a); };
boot().catch((e) => { console.error(e); screen(`<div class="scr pop"><div class="card"><h2>Hru sa nepodarilo spustiť</h2><p>Tento telefón alebo prehliadač nezvláda 3D grafiku. Skús aktuálny Chrome alebo Safari.</p></div></div>`); });
