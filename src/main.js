import '@fontsource/baloo-2/latin-500.css'; import '@fontsource/baloo-2/latin-ext-500.css'; import '@fontsource/baloo-2/latin-700.css'; import '@fontsource/baloo-2/latin-ext-700.css'; import '@fontsource/baloo-2/latin-800.css'; import '@fontsource/baloo-2/latin-ext-800.css';
import './style.css';
import * as THREE from 'three';
import { TEX, bakers } from './textures.js';
import { Post } from './post.js';
import { World } from './kit.js';
import { B as SEGS } from './segs.js';
import { LEVELS, GAMES, defOf } from './levels.js';
import { save, SHOP } from './save.js';
import { dress } from './cosmetics.js';
import { makeGombicka, makeDrevko, Anim } from './models.js';
import { M, FADE } from './materials.js';
import { Body } from './physics.js';
import { Net } from './net.js';
import { initAudio, sfx, toggleSound, mood } from './audio.js';
import { initFx, spawnPart, burst, puff, partsTick, addWave, waves, wavesTick, clearFx, addShot, shotsTick, shots, warmFx, umbrella } from './fx.js';

const VER = '2.0', $ = (s) => document.querySelector(s), ui = $('#ui'), hud = $('#hud');
const Q = new URLSearchParams(location.search), TICK = 1 / 60, clamp = THREE.MathUtils.clamp, V3 = THREE.Vector3;
const NAME = { d: 'Drevko', g: 'Gombička' }, other = (c) => (c === 'd' ? 'g' : 'd');
const screen = (html) => { ui.innerHTML = html; return (s) => ui.querySelector(s); };
const esc = (s) => String(s).replace(/[^\w-]/g, '');

let renderer, scene, camera, post, W = null, net = null, solo = false, playing = false, paused = false, me = 'g', isHost = true, cur = null, loading = false;
const chars = {}; let sun, rim, hemi, lamp, shake = 0, flash = 0, stopT = 0, camYaw = 0, camPitch = 0.36, lookIdle = 9, bot = false;
const camP = new V3(0, 5, 14), camF = new V3(), tmp = new V3(), tmp2 = new V3();
const mine = () => chars[me], versus = () => cur && cur.l >= 100, targetById = (id) => W.target(id), segOf = (c) => W.segAt(c.b.p.z);

class Char {
  constructor(who) {
    this.who = who; this.model = who === 'g' ? makeGombicka() : makeDrevko(); this.anim = new Anim(this.model); this.b = new Body(); this.cp = 0; this.dead = 0; this.dn = 0; this.rev = 0; this.hp = 3; this.lost = 0; this.rope = null; this.pull = null; this.aimT = 0; this.shotCd = 0; this.net = []; this.local = true; this.steps = 0; this.speed = 0;
    scene.add(this.model.root); this.vis = new V3(); this.input = { x: 0, z: 0, jump: false, held: false, act: false };
    this.line = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8, 24, true), M.yarn(0xf04f6a).clone()); this.line.geometry.translate(0, 0.5, 0); this.line.frustumCulled = false; this.line.castShadow = true; this.line.visible = false; scene.add(this.line); this.lp = this.line.geometry.attributes.position.array.slice(); this.lineT = 0;
    this.umb = umbrella(who === 'g' ? 0xd8404a : 0x2f8fa8); this.umb.visible = false; scene.add(this.umb);
  }
  spawn(cp = this.cp) {
    this.cp = cp; const c = W.cps[cp], s = this.who === 'd' ? -1 : 1, p = c.pos ? c.pos() : c; this.b.place(p.x + (c.who ? 0 : s * (c.hop ? 0.6 : 1.15)), p.y + (c.pos ? 0.4 : 1.1), p.z); this.b.yaw = Math.PI; this.b.stun = 0; this.b.inv = 1.4; this.b.grounded = false; this.rope = this.pull = null; this.hp = 3; this.dn = this.dead = this.rev = 0;
  }
}
// ---------- Udalosti medzi telefónmi ----------
function event(e, fromNet) {
  if (!fromNet) net?.send({ t: 'e', e }); if (!W) return; const c = chars[e.w];
  switch (e.k) {
    case 'use': if (isHost) { W.use(e.id, e.w); } if (!fromNet) sfx('nail'); break;
    case 'shot': if (fromNet) shoot(c, e.id, false); break;
    case 'item': { const q = W.items[e.i]; if (q && !q.got) { q.got = true; if (!versus()) save.got(cur.l, q.k, e.i); burst(q.p, q.k === 'c' ? 0xffc845 : 0xdfe8f8, 12, 3.4); sfx(q.k === 't' ? 'good' : c === mine() ? 'coin' : 'coin2'); if (q.k === 't') toast('Strieborný náprstok!'); } break; }
    case 'love': c.anim.wave = 1.3; sfx('love'); for (let i = 0; i < 5; i++) spawnPart(new V3(c.vis.x + (Math.random() - 0.5) * 0.6, c.vis.y + 1.9, c.vis.z), new V3((Math.random() - 0.5) * 0.9, 1.6 + Math.random(), 0), 0xff6a7a, 0.28, 1.5, 'heart'); break;
    case 'poof': burst(new V3(e.x, e.y + 0.6, e.z), 0xfff0d8, 16, 4); sfx('poof'); break;
    case 'wave': addWave(e.x, e.y, e.z, e.r); break;
    case 'stop': stopT = 0.09; break;
    case 'up': { const q = chars[e.w]; if (q.local) revive(q); break; }
    case 'wipe': clearFx(); toast('Skúste to znova od začiatku kola'); sfx('poof'); for (const q of Object.values(chars)) if (q.local) q.spawn(); if (isHost) W.segs.forEach((s) => s.reset?.(s.s)); break;
    case 'fx': sfx(e.s); if (e.h) shake = Math.max(shake, e.h); if (e.b) burst(new V3(...e.b), e.c || 0xffb04a, e.n || 24, 7);
  }
}
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }

// ---------- Zdravie ----------
function hurt(c, x, z, f = 9) {
  const b = c.b; if (c.dn || c.dead || b.inv > 0) return; const dx = b.p.x - x, dz = b.p.z - z, l = Math.hypot(dx, dz) || 1; b.v.set(dx / l * f, 6.5, dz / l * f); b.grounded = false; b.stun = 0.55; b.inv = 1.6; c.rope = null; if (!solo || c === mine()) c.pull = null; c.anim.hit(2); sfx('hit');
  if (c === mine()) { shake = 0.6; flash = 1; navigator.vibrate?.(60); } burst(new V3(b.p.x, b.p.y + 0.8, b.p.z), 0xfff0d8, 10, 4);
  if (versus()) { c.lost++; return; } if (cur.easy) return; if (--c.hp <= 0) { c.hp = 0; c.dn = solo ? 3 : 10; c.rev = 0; c.pull = c.rope = null; sfx('poof'); }
}
function revive(c) { if (!c.dn) return; c.dn = 0; c.rev = 0; c.hp = 2; c.b.inv = 2; sfx('good'); c.anim.hit(-3); for (let i = 0; i < 6; i++) spawnPart(new V3(c.vis.x + (Math.random() - 0.5), c.vis.y + 1, c.vis.z), new V3(0, 1.6, 0), 0xff6a7a, 0.25, 1.2, 'heart'); }
function downTick(c, dt) {
  c.dn -= dt; const o = chars[other(c.who)], fight = segOf(c).boss && segOf(c).fight(segOf(c).s), near = !solo && !o.dn && !o.dead && o.b.p.distanceTo(c.b.p) < 2; c.rev = near ? c.rev + dt : Math.max(0, c.rev - dt); if (c.rev > 1.4) return revive(c);
  if (c.dn <= 0 || (o.dn && !solo)) { if (fight) { if (!c.wiped || performance.now() - c.wiped > 2500) { c.wiped = o.wiped = performance.now(); event({ k: 'wipe' }); } } else { c.spawn(); puff(c.b.p, 10); } }
}
// ---------- Mierenie a schopnosti ----------
function shoot(c, id, own) { const t = targetById(id); if (!t) return; if (own) c.model.root.position.copy(c.b.p); const from = c.model.hand.getWorldPosition(new V3()); addShot(W.theme.shotKind, from, t, own, id, c.who); c.aimT = 0.4; c.shotCd = 0.35; c.anim.hit(1.2); sfx('shot'); c.b.yaw = Math.atan2(t.pos.x - c.b.p.x, t.pos.z - c.b.p.z); for (let i = 0; i < 4; i++) spawnPart(from, new V3((Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2), 0xffe2b0, 0.1, 0.3, 'puff'); }
const okT = (t, p) => { const s = W.segs[t.seg]; return Math.abs(W.segAt(p.z).i - t.seg) <= 1 && t.ok(p, s.s); };
function bestTarget(c) {
  let best = null, bs = 1e9; const p = c.b.p, fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
  for (const t of W.targets) {
    if (t.who !== c.who || Math.abs(t.pos.z - p.z) > t.range + 1 || !okT(t, p)) continue; const dx = t.pos.x - p.x, dy = t.pos.y - p.y - 1, dz = t.pos.z - p.z, d = Math.hypot(dx, dy, dz); if (d > t.range) continue;
    const l = Math.hypot(dx, dz) || 1, dot = (dx * fx + dz * fz) / l; if (dot < (t.all ? -1 : -0.35)) continue; const s = t.aim === 'x' ? Math.abs(dx) * 4 + d * 0.1 : d + (1 - dot) * 7; if (s < bs) { bs = s; best = t; }
  } return best;
}
function abilities(c, dt) {
  const i = c.input, b = c.b, press = i.act && !c.wasAct, idle = solo && c !== mine(), sg = segOf(c); c.wasAct = i.act; c.shotCd -= dt; c.aimT -= dt; c.tg = !c.rope && !c.pull ? bestTarget(c) : null; const glider = sg.glide && c.who === sg.k.ho;
  if (press && !b.stun) { const t = c.tg; if (!t) { if (!glider) sfx('no'); } else if (t.kind === 'shoot') { if (c.shotCd <= 0) { event({ k: 'shot', w: c.who, id: t.id }); shoot(c, t.id, true); } } else { c.lineT = 0; sfx('thread'); if (t.kind === 'swing') { c.rope = { id: t.id, x: t.pos.x, y: t.pos.y, z: t.pos.z, len: Math.hypot(t.pos.x - b.p.x, t.pos.y - b.p.y - 1.1, t.pos.z - b.p.z) }; b.grounded = false; if (Math.hypot(b.v.x, b.v.z) < 4) { const l = Math.hypot(t.pos.x - b.p.x, t.pos.z - b.p.z) || 1; b.v.x += (t.pos.x - b.p.x) / l * 3; b.v.z += (t.pos.z - b.p.z) / l * 3; } } else { c.pull = t.id; } } }
  if (!i.act && !idle) { if (c.rope) { c.rope = null; b.v.y = Math.max(b.v.y, 0) * 0.7 + 6.4; b.air = 1; sfx('release'); c.anim.spin = 1; } if (c.pull) { c.pull = null; sfx('release'); } }
  if (c.pull) { const t = targetById(c.pull); if (!t || t.who !== c.who || !okT(t, b.p) || t.pos.distanceTo(b.p) > t.range + 4) c.pull = null; }
  c.glide = !!(glider && i.act && !b.grounded && !c.pull && !c.rope); if (c.glide) { if (sg.up(b.p)) b.v.y += (6.5 - b.v.y) * Math.min(1, dt * 4) + 30 * dt; else b.v.y = Math.max(b.v.y, -2.1); }
}
function turnTo(b, a, k) { b.yaw += Math.atan2(Math.sin(a - b.yaw), Math.cos(a - b.yaw)) * Math.min(1, k); }
function charTick(c, dt) {
  if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { const h = c.hp; c.spawn(); c.hp = Math.max(1, h); puff(c.b.p, 10); sfx('land'); } return; }
  const b = c.b, p = b.p, i = c.input, idle = solo && c !== mine(), cols = W.colsFor(p.z);
  if (c.dn > 0) { b.step(dt, { x: 0, z: 0 }, cols, null, c.who); if (p.y < W.floorY(p.z) - 8) c.spawn(); else downTick(c, dt); return; }
  if (c.pull && idle) i.x = i.z = 0; abilities(c, dt); const sl = c.pull ? 0.55 : 1; b.step(dt, { x: i.x * sl, z: i.z * sl, jump: i.jump, held: i.held || c.glide }, cols, c.rope, c.who); i.jump = false;
  if (b.jumped) { sfx(b.jumped === 2 ? 'jump2' : 'jump'); c.anim.hit(-3.2); puff(p, 4); if (b.jumped === 2) c.anim.spin = 1; } if (b.landed) { sfx('land'); c.anim.hit(Math.min(5, b.landed * 0.32)); puff(p, 6); }
  const hs = Math.hypot(b.v.x, b.v.z); if (Math.hypot(i.x, i.z) > 0.1 && c.aimT <= 0 && !c.pull) turnTo(b, Math.atan2(i.x, i.z), dt * 14); else if (c.pull) { const t = targetById(c.pull); if (t) turnTo(b, Math.atan2(t.pos.x - p.x, t.pos.z - p.z), dt * 12); }
  if (b.grounded && hs > 2) { c.steps += hs * dt; if (c.steps > 1.75) { c.steps = 0; if (c === mine()) sfx('step'); } }
  if (!idle) for (const s of W.segs) if (s.hazard && Math.abs(s.i - segOf(c).i) <= 1) { const h = s.hazard(c); if (h) { if (h[2] === 0) { const dx = p.x - h[0], dz = p.z - h[1], l = Math.hypot(dx, dz) || 1; p.x += dx / l * 6 * dt; p.z += dz / l * 6 * dt; } else hurt(c, h[0], h[1], h[2]); } }
  if (c.dn) return; for (const q of W.items) if (!q.got && Math.abs(q.p.z - p.z) < 1.5 && Math.hypot(q.p.x - p.x, q.p.y - p.y - 0.8, q.p.z - p.z) < 1.35) event({ k: 'item', i: q.i, w: c.who });
  if (b.grounded) for (let k = c.cp + 1; k < W.cps.length; k++) { const q = W.cps[k]; if (q.z < p.z - 30) break; if ((!q.who || q.who === c.who) && p.z < q.z + 1.5 && p.y > q.y - 0.5 && !(q.fight && !W.segs[q.seg].fight(W.segs[q.seg].s))) { if (q.seg !== W.cps[c.cp].seg) c.hp = 3; c.cp = k; } }
  if (p.y < W.floorY(p.z) - 7) { event({ k: 'poof', x: p.x, y: p.y, z: p.z }); c.dead = 1; c.rope = c.pull = null; }
}
function tick(dt) {
  window.__bot?.(); // len automatické testy
  if (isHost) W.host(dt); else W.follow(dt);
  W.tick(dt); for (const c of Object.values(chars)) if (c.local) charTick(c, dt); wavesTick(dt, chars, (c, x, z, f) => { if (!(solo && c !== mine()) && !W.won) hurt(c, x, z, f); }); shotsTick(dt, (s) => { if (s.own) event({ k: 'use', id: s.id, w: s.who }); else sfx('nail'); });
  if (!versus() && playing) { const s = Math.min(segOf(chars.d).i, segOf(chars.g).i); if (s > cur.seg) { cur.seg = s; if (s > (cur.saved || 0) && !W.won) { cur.saved = s; save.check(cur.l, s, Math.round(W.time)); toast('Postup uložený'); } } }
}

// ---------- Načítanie levelu ----------
let LT = null, dk = 0, warmed = false, wonShown = false, ready = true; const col = new THREE.Color(), colD = new THREE.Color(0x120c18);
function setLight(t) { LT = t.light; scene.background = new THREE.Color(LT.bg); scene.fog = new THREE.Fog(LT.fog, LT.near, LT.far); sun.color.set(LT.sun); hemi.color.set(LT.hemi[0]); hemi.groundColor.set(LT.hemi[1]); for (const c of Object.values(chars)) c.line.material.color.set(c.lineC || t.thread); dk = 0; lightTick(1); }
function lightTick(dt) { const d = playing && W?.segAt(mine().vis.z).dark && mine().vis.z < W.segAt(mine().vis.z).z0 - 1.5 ? 1 : 0; dk += (d - dk) * Math.min(1, dt * 2.4); const k = 1 - dk * 0.93; sun.intensity = LT.si * k; hemi.intensity = LT.hemi[2] * (1 - dk * 0.84); rim.intensity = 0.75 * k; scene.environmentIntensity = LT.env * (1 - dk * 0.86); scene.background.copy(col.set(LT.bg)).lerp(colD, dk); scene.fog.color.copy(col.set(LT.fog)).lerp(colD, dk); scene.fog.near = LT.near + (9 - LT.near) * dk; scene.fog.far = LT.far + (46 - LT.far) * dk; lamp.intensity = dk * 60; if (dk > 0.01) { const m = mine().vis; lamp.position.set(m.x, m.y + 4, m.z + 0.2); } }
const nextTick = () => new Promise((r) => setTimeout(r, 0));
async function buildWorld(def, seed, seg, onP) {
  loading = true; clearFx(); W?.dispose(); W = null; setLight(def.theme); const w = new World(scene, def, seed, chars, event); Object.assign(w, { me: () => me, solo, easy: cur?.easy, bots: Q.has('test') && !!window.__bots, emitLocal: (k, p) => spawnPart(p, new V3(0, 7, 0), 0xffffff, 0.07, 1.1, 'wind') });
  await w.build(SEGS, onP); if (cur && cur.l < 100) for (const it of w.items) if (save.has(cur.l, it.k, it.i)) it.got = true; w.solveTo(seg); W = w; for (const c of Object.values(chars)) { c.net.length = 0; c.lost = 0; dress(c); c.line.material.color.set(c.lineC || def.theme.thread); const k = w.cps.findIndex((q) => q.seg === seg && (!q.who || q.who === c.who)); c.wiped = 0; c.spawn(k); c.vis.copy(c.b.p); }
  // skompilovať všetky shadery a nahrať geometriu pred začiatkom, aby hra nesekala
  const wf = warmFx(); scene.add(wf); addWave(0, 0, 0); const hid = [], cull = []; scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } });
  renderer.setRenderTarget(post.main); await renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); if (!warmed) { warmed = true; await post.warm(); } post.render(scene, camera, 9, 0, 0); await nextTick(); hid.forEach((o) => { o.visible = false; }); cull.forEach((o) => { o.frustumCulled = true; }); clearFx(); scene.remove(wf); acc = 0; loading = false;
}
const loadScreen = (t, p) => { const s = screen(`<div class="scr load"><div><h2>${t}</h2><p>${p}</p><div class="bar"><i></i></div><p id="ls"></p></div></div>`); return (k) => { const b = s('.bar i'); if (b) b.style.transform = `scaleX(${k})`; }; };
async function startLevel(m) {
  cur = { l: m.l, id: m.id, seed: m.seed, seg: m.seg, saved: m.seg, easy: m.easy }; playing = false; wonShown = false; paused = false; hud.hidden = true; ready = solo || m.run; const def = defOf(m.l), t0 = performance.now(), pr = loadScreen(m.l < 100 ? `${m.l + 1}. ${def.name}` : def.name, m.l < 100 ? def.story : def.text); await nextTick();
  try { await buildWorld(def, m.seed, m.seg, pr); } catch (e) { console.error(e); const s = screen('<div class="scr pop"><div class="card"><h2>Level sa nepodarilo načítať</h2><p>Zavri ostatné aplikácie a skús to znova.</p><button class="btn main" id="a">Obnoviť hru</button></div></div>'); s('#a').onclick = () => location.reload(); return; }
  if (cur.id !== m.id) return; W.time = m.t || 0; const wait = (Q.has('test') ? 0 : 2600) - (performance.now() - t0); if (wait > 0) await new Promise((r) => setTimeout(r, wait)); if (cur?.id !== m.id) return;
  if (!isHost) { net.send({ t: 'rdy', id: m.id }); if (m.run) go(); else { const e = $('#ls'); if (e) e.textContent = 'Čakám na hostiteľa'; } } else if (solo || peerReady === m.id) { net?.send({ t: 'go', id: m.id }); go(); } else { const e = $('#ls'); if (e) e.textContent = 'Druhý telefón ešte načítava'; }
}
function go() { if (playing) return; ready = playing = true; ui.innerHTML = ''; hud.hidden = false; $('#bSwap').hidden = !solo; $('#rot').classList.add('need'); hudChar(); for (const c of Object.values(chars)) { c.local = solo || c.who === me; c.vis.copy(c.b.p); } camYaw = 0; camPitch = 0.36; camF.copy(chars[me].b.p); camTick(0.016, true); mood.key = cur.l < 100 ? cur.l : 6; last = performance.now(); }
let peerReady = null;
const pickLevel = (l, seg = 0, t = 0) => { const m = { t: 'lvl', l, id: Math.random().toString(36).slice(2, 8), seg, seed: 1 + Math.floor(Math.random() * 99), easy: save.easy() ? 1 : 0, tm: t }; peerReady = null; net?.send(m); startLevel({ ...m, t }); };

// ---------- Sieť ----------
const r2 = (x) => Math.round(x * 100) / 100; let sendT = 0, wT = 0;
function netSend(dt) {
  if (!net?.open) return; sendT += dt; wT += dt; const c = mine(), b = c.b;
  if (sendT > 0.045) { sendT = 0; net.send({ t: 'p', i: cur.id, p: [r2(b.p.x), r2(b.p.y), r2(b.p.z)], v: [r2(c.speed), r2(b.v.y)], y: r2(b.yaw), g: b.grounded ? 1 : 0, r: c.rope?.id || null, u: c.pull, d: c.dead > 0 ? 1 : 0, n: r2(c.dn), h: c.hp, l: c.lost, a: c.glide ? 1 : 0 }); }
  if (isHost && wT > 0.066) { wT = 0; net.send({ t: 'w', i: cur.id, w: W.pack() }); }
}
const saveMsg = (t, x = {}) => ({ t, ver: VER, sv: save.d, ...x });
function wear() { net?.send({ t: 'wear', w: me, on: save.d.on[me] }); }
function gotSave(m) { save.merge(m.sv); wrongVer = m.ver !== VER; const o = m.sv?.on?.[other(me)]; if (o) setWear(other(me), o); }
function setWear(w, on) { const o = {}; for (const k of ['hat', 'col', 'thr', 'tr']) if (save.item(on?.[k])?.slot === k) o[k] = on[k]; save.d.on[w] = o; if (chars[w]) { dress(chars[w]); if (W) chars[w].line.material.color.set(chars[w].lineC || W.theme.thread); } }
let wrongVer = false;
function onData(m) {
  switch (m.t) {
    case 'hello': if (!isHost) { me = m.you === 'd' ? 'd' : 'g'; gotSave(m); net.send(saveMsg('sv')); if (!cur && !loading) mapScreen(); } return;
    case 'sv2': gotSave(m); return;
    case 'sv': gotSave(m); if (!cur && !loading) mapScreen(); return;
    case 'wear': if (m.w === other(me)) setWear(m.w, m.on); return;
    case 'lvl': if (!isHost && defOf(m.l) && cur?.id !== m.id) startLevel({ ...m, seg: clamp(m.seg | 0, 0, defOf(m.l).segs.length - 1), t: m.tm }); return;
    case 'rdy': if (isHost) { peerReady = m.id; if (cur?.id === m.id && !loading && !playing && W) { net.send({ t: 'go', id: m.id }); go(); } } return;
    case 'go': if (!isHost && cur?.id === m.id && !loading) go(); return;
    case 'map': if (!isHost) toMap(); return;
  }
  if (!cur || !W || loading) return; const c = chars[other(me)];
  if (m.t === 'p' && m.i === cur.id && Array.isArray(m.p) && !solo) { c.net.push({ at: performance.now(), ...m }); if (c.net.length > 30) c.net.shift(); if (m.u && m.u !== c.pull || m.r && !c.wasR) c.lineT = 0; c.pull = m.u; c.rope = m.r ? targetById(m.r)?.pos : null; c.wasR = m.r; c.dead = m.d; c.dn = m.n; c.hp = m.h; c.lost = m.l | 0; c.glide = !!m.a; c.b.p.set(...m.p); c.b.grounded = !!m.g; }
  else if (m.t === 'w' && !isHost && m.i === cur.id) W.unpack(m.w); else if (m.t === 'e' && m.e) event(m.e, true);
}
function interp(c) {
  const L = c.net; if (!L.length) { c.vis.copy(c.b.p); return; } const at = performance.now() - 110; let i = L.length - 1; while (i > 0 && L[i].at > at) i--; const a = L[i], b = L[i + 1] || a, k = b === a ? 0 : clamp((at - a.at) / (b.at - a.at), 0, 1);
  if (Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]) > 4) c.vis.set(...b.p); else c.vis.set(a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k, a.p[2] + (b.p[2] - a.p[2]) * k);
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
function swap() { const o = mine(); o.input.x = o.input.z = 0; o.input.act = false; o.input.held = false; me = other(me); mine().wasAct = press.act; hudChar(); camYaw *= 0.5; sfx('love'); mine().anim.wave = 0.7; }

// ---------- Kamera ----------
const WIDE = { boss: 3, lanes: 1.6, roll: 2.2, ride: 2, tower: 1, wind: 2.2, timed: 1.4, code: 1, arena: 3.4 };
function camTick(dt, snap) {
  const c = mine(), p = c.vis, sg = W.segAt(p.z), s = sg.s, lz = p.z - sg.z0; lookIdle += dt; const fight = sg.boss && sg.fight(s), code = sg.type === 'code' && !s.op && lz < -4, bx = fight ? s.x : 0, bz = fight ? sg.z0 + s.z : 0;
  if (lookIdle > (fight ? 0.6 : 2.2)) { const want = fight ? Math.atan2(p.x - bx, p.z - bz) : 0, mv = Math.hypot(c.input.x, c.input.z) > 0.2 || fight; if (mv && !(fight && Math.hypot(p.x - bx, p.z - bz) < 3)) camYaw += Math.atan2(Math.sin(want - camYaw), Math.cos(want - camYaw)) * Math.min(1, dt * (fight ? 1.8 : 0.9)); camPitch += ((fight ? 0.44 : code ? 0.1 : sg.type === 'arena' ? 0.6 : 0.36) - camPitch) * Math.min(1, dt * 0.8); }
  const wide = c.rope ? 1.5 : WIDE[sg.type] || 0, dist = 8.2 + wide, k = snap ? 1 : 1 - Math.exp(-dt * 9), ky = snap ? 1 : 1 - Math.exp(-dt * 5), lx = p.x + c.b.v.x * 0.06 - Math.sin(camYaw) * 1.2, lzz = p.z - Math.cos(camYaw) * 1.6;
  camF.x += (lx - camF.x) * k; camF.z += (lzz - camF.z) * k; camF.y += (Math.max(p.y, W.floorY(p.z) - 3) + (code ? 3.7 : fight ? 2.7 : 1.55) - camF.y) * ky; const cp = Math.cos(camPitch); camP.set(camF.x + Math.sin(camYaw) * dist * cp, camF.y + Math.sin(camPitch) * dist, camF.z + Math.cos(camYaw) * dist * cp);
  if (sg.camMin && camP.x < sg.camMin && lz < -6) camP.x = sg.camMin; if (sg.type === 'climb' && p.y < sg.y0 + 8 && camP.z < sg.z0 - 13) camP.z = sg.z0 - 13;
  camera.position.copy(camP); shake = Math.max(0, shake - dt * 1.6); const q = shake * shake * 0.45, t = performance.now() / 33; camera.position.x += Math.sin(t * 1.7) * q; camera.position.y += Math.sin(t * 2.3) * q; camera.lookAt(camF.x, camF.y + 0.25, camF.z);
}

// ---------- HUD ----------
const ICON = { d: '<svg viewBox="0 0 24 24"><path d="M4 4l5.500 1.500L6 9zM8 8l12 12"/><path d="M15 4v3M20 9h-3M18.500 5.500l-2 2"/></svg>', g: '<svg viewBox="0 0 24 24"><path d="M8 4h9M8 20h9M9 4v16M16 4v16M9 9l7-2M9 13l7-2M9 17l7-2M16 17c4 0 3-6 6-6"/></svg>', shoot: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>', hold: '<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="6"/><path d="M12 2v6"/></svg>', umb: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 18 0zM12 12v6a2.500 2.500 0 0 0 5 0"/></svg>' };
let lastHint = '', hintT = 0, hintAge = 0, lastIcon = '', hudKey = '';
function hudChar() { $('#bAct').className = me; $('#mate').className = other(me); lastHint = lastIcon = hudKey = ''; }
function hintText() {
  const c = mine(), o = chars[other(me)], p = c.b.p, s = W.segAt(p.z); if (W.won) return ''; if (c.dn && !solo) return 'Vydrž, spoluhráč ťa môže zdvihnúť'; if (o.dn && !solo) return `${NAME[o.who]} leží na zemi. Pribehni k ${o.who === 'g' ? 'nej' : 'nemu'} a zostaň stáť blízko`; const h = s.hint?.(me, s.s, p.z - s.z0, p.y - s.y0) || '';
  return h === 'move' ? (touch ? 'Ľavou stranou chodíš, pravou otáčaš pohľad. Skočiť môžeš aj dvakrát.' : 'WASD pohyb, medzerník skok (aj dvakrát), E schopnosť') : h;
}
const hearts = (n) => [0, 1, 2].map((i) => `<i class="${i < n ? '' : 'x'}"></i>`).join('');
function hudTick(dt) {
  const c = mine(), o = chars[other(me)], sg = W.segAt(c.b.p.z), vs = versus(); let key = [c.hp, o.hp, c.dn > 0, cur.easy, vs].join(); if (!vs) { let n = 0, t = 0, N = 0, TT = 0; for (const q of W.items) if (q.k === 'c') { N++; n += q.got; } else { TT++; t += q.got; } key += n + '/' + t; if (key !== hudKey) { $('#coins').innerHTML = `<i></i><b>${n} / ${N}</b><i class="t"></i><b>${t} / ${TT}</b>`; $('#hearts').innerHTML = cur.easy ? '' : `<span class="${me}">${hearts(c.hp)}</span><span class="${o.who} s">${hearts(o.hp)}</span>`; } hudKey = key; } else { const s = W.segs.at(-1), q = s.s; $('#hearts').innerHTML = ''; $('#coins').innerHTML = s.mode === 'race' ? `<b>${Math.floor(W.time)} s</b>` : `<b class="vs">Drevko ${q.sc[0]} : ${q.sc[1]} Gombička</b><b>${q.cd > 0 ? Math.ceil(q.cd) : Math.ceil(q.t) + ' s'}</b>`; }
  hintT -= dt; if (hintT <= 0) { hintT = 0.3; const h = hintText(); if (h === lastHint) { hintAge += 0.3; if (hintAge > (W.segAt(mine().b.p.z).type === 'code' ? 3.5 : 6)) $('#hint').classList.remove('on'); } else { lastHint = h; hintAge = 0; const e = $('#hint'); e.classList.toggle('on', !!h); if (h) e.textContent = h; } }
  const t = c.pull ? targetById(c.pull) : c.tg, r = $('#ret'), gl = sg.glide && me === sg.k.ho, ic = t ? (t.kind === 'shoot' ? 'shoot' : 'hold') : gl ? 'umb' : me; if (ic !== lastIcon) { lastIcon = ic; $('#bAct').innerHTML = ICON[ic]; } $('#bAct').classList.toggle('idle', !t && !c.rope && !gl);
  if (t) { tmp.copy(t.pos).project(camera); r.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`; r.classList.toggle('on', tmp.z < 1); r.querySelector('.p').style.strokeDashoffset = 163.4 * (1 - (c.pull && t.prog ? clamp(t.prog(W.segs[t.seg].s), 0, 1) : 0)); } else r.classList.remove('on');
  const m = $('#mate'); tmp.copy(o.vis).setY(o.vis.y + 2.35).project(camera); const beh = tmp.z > 1; if (beh) tmp.multiplyScalar(-1); const off = beh || Math.abs(tmp.x) > 0.93 || Math.abs(tmp.y) > 0.9; if (off) { const k = Math.max(Math.abs(tmp.x) / 0.9, Math.abs(tmp.y) / 0.82, 0.01); tmp.x /= k; tmp.y /= k; } m.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`; m.style.opacity = off || o.dn ? 1 : 0; m.classList.toggle('sos', o.dn > 0); m.textContent = o.dn > 0 ? Math.ceil(o.dn) : '';
  $('#down').hidden = !c.dn; if (c.dn) $('#down').textContent = Math.ceil(c.dn); const bb = $('#bossbar'), on = !!sg.boss && sg.fight(sg.s); bb.hidden = !on; if (on) { if (bb.dataset.n !== sg.name) { bb.dataset.n = sg.name; bb.innerHTML = `<span>${sg.name}</span><div>${'<i></i>'.repeat(sg.hpMax)}</div>`; } bb.querySelectorAll('i').forEach((q, i) => q.classList.toggle('x', i >= sg.s.hp)); } mood.boss = on;
  $('#net').textContent = solo || !net || net.open ? '' : 'Čakám na spoluhráča';
}

// ---------- Kreslenie ----------
const up = new V3(0, 1, 0), hp = new V3(), tp = new V3(), dirv = new V3();
function drawLine(c, dt) {
  const L = c.line, t = c.rope || (c.pull && targetById(c.pull)?.pos); L.visible = !!t && !c.dead; if (!L.visible) return; c.lineT = Math.min(1, c.lineT + dt * 7);
  c.model.hand.getWorldPosition(hp); tp.set(t.x, t.y, t.z); tp.lerpVectors(hp, tp, c.lineT); const len = hp.distanceTo(tp) || 0.01; L.position.copy(hp); L.quaternion.setFromUnitVectors(up, dirv.subVectors(tp, hp).normalize());
  const a = L.geometry.attributes.position, wob = (1 - c.lineT) * 0.5 + 0.02, T = performance.now() / 60; for (let i = 0; i < a.count; i++) { const y = c.lp[i * 3 + 1], s = Math.sin(y * Math.PI); a.setXYZ(i, c.lp[i * 3] + Math.sin(y * 12 + T) * wob * s, y * len, c.lp[i * 3 + 2] + Math.cos(y * 11 + T) * wob * s); } a.needsUpdate = true;
}
const RB = [0xff5a5a, 0xffb03a, 0xffe85a, 0x5ad07a, 0x4aa8f0, 0xb06af0];
function drawChar(c, dt, al) {
  const m = c.model.root, b = c.b; if (c.local) { c.vis.lerpVectors(b.q, b.p, al); if (b.q.distanceToSquared(b.p) > 9) c.vis.copy(b.p); c.speed = Math.hypot(b.v.x, b.v.z); c.vy = b.v.y; c.gr = b.grounded; } else interp(c);
  m.visible = !c.dead && !(b.inv > 0 && b.stun <= 0 && b.inv < 1.3 && Math.floor(b.inv * 14) % 2 === 0 && c.local && playing); m.position.copy(c.vis); m.rotation.y = b.yaw; const pt = c.pull && W && targetById(c.pull)?.pos;
  c.anim.update(dt, { speed: c.dn ? 0 : c.speed, vy: c.vy || 0, grounded: !!c.gr, aim: c.aimT > 0 || !!c.pull || !!c.rope || c.glide, swing: !!c.rope || c.glide, lean: clamp((c.vy || 0) * 0.05, -0.6, 0.6), pitch: pt ? Math.atan2(pt.y - c.vis.y - 1, Math.hypot(pt.x - c.vis.x, pt.z - c.vis.z)) : c.aimT > 0 ? 0.5 : 0 }); if (c.aimT > 0 && !c.local) c.aimT -= dt;
  c.lay = (c.lay || 0) + ((c.dn > 0 ? 1 : 0) - (c.lay || 0)) * Math.min(1, dt * 9); if (c.lay > 0.01) { m.rotation.order = 'YXZ'; m.rotation.x = -c.lay * 1.45; m.position.y += c.lay * 0.3; } else m.rotation.x = 0; m.updateMatrixWorld(true); drawLine(c, dt);
  c.umb.visible = !!c.glide && m.visible; if (c.umb.visible) { c.model.hand.getWorldPosition(c.umb.position); c.umb.rotation.set(Math.sin(performance.now() / 260) * 0.08, b.yaw, clamp(b.v.x * -0.03, -0.3, 0.3)); }
  if (c.trail && playing && c.speed > 3 && m.visible && (c.trT = (c.trT || 0) - dt) < 0) { c.trT = 0.07; spawnPart(new V3(c.vis.x, c.vis.y + 0.25, c.vis.z), new V3((Math.random() - 0.5) * 0.6, c.trail.id === 'tr-spark' ? 2.4 : 0.8, (Math.random() - 0.5) * 0.6), c.trail.c || RB[(c.trN = (c.trN || 0) + 1) % 6], c.trail.id === 'tr-heart' ? 0.14 : 0.1, 0.8, c.trail.id === 'tr-heart' ? 'heart' : c.trail.c ? '' : 'wind'); }
}
let acc = 0, last = 0, T = 0, fpsA = 0, fpsN = 0, scale = 1, cool = 3; const showcase = { yaw: 0 };
function frame(now) {
  const real = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; T += real; if (loading || !W) return; stopT = Math.max(0, stopT - real); const run = playing && !(paused && solo), dt = run && !stopT ? real : 0;
  if (playing) readInput(); if (!bot) { acc += dt; let n = 0; while (acc >= TICK && n++ < 6) { tick(TICK); acc -= TICK; } if (n > 6) acc = 0; }
  render(real, bot ? 1 : acc / TICK); if (playing) { netSend(real); if (W.won && !wonShown) win(); }
  if (real < 0.09 && !document.hidden && !Q.has('hq')) { fpsA += real; if (++fpsN >= 50) { const ms = fpsA / fpsN * 1000; fpsA = fpsN = 0; if (--cool < 0) { if (ms > 23 && scale > 0.5) { scale = Math.max(0.5, scale - (ms > 34 ? 0.2 : 0.1)); if (scale < 0.72) post.ao = false; resize(); cool = 2; try { localStorage.setItem('gd-q', scale.toFixed(2)); } catch {} } } } }
}
function render(dt, al) {
  for (const c of Object.values(chars)) drawChar(c, dt, al); partsTick(dt, camYaw); flash = Math.max(0, flash - dt * 2.4);
  let focus = 8.5; if (playing) { camTick(dt); focus = camera.position.distanceTo(mine().vis); FADE.uFade.value.set(focus - 1.5, mine().vis.y + 0.35, camera.aspect, post.h); hudTick(dt); } else { showcase.yaw = Math.sin(T * 0.13) * 0.22; const a = showcase.yaw + 0.12, f = chars.d.vis, sh = showcase.shop ? 1.1 : 0; const X = sh ? chars[me].vis.x + 1.5 : -1.3, R = sh ? 3.4 : 5.2; camera.position.set(X + Math.sin(a) * R, 1.75 - sh * 0.3, 0.2 + Math.cos(a) * R); camera.lookAt(X - 0.05, sh ? 1.15 : 1.35, 0.1); focus = R - 0.6; FADE.uFade.value.set(0, 0, 1, 1); void f; }
  const f = playing ? mine().vis : tmp2.set(0, 0, 0), s = 3; sun.target.position.set(Math.round(f.x / s) * s, Math.round(f.y / s) * s, Math.round((f.z - 5) / s) * s); sun.position.copy(sun.target.position).add(tmp.set(21, 25, 7)); lightTick(dt); W.setNear(f.z); W.view(dt, camera.position); post.render(scene, camera, focus, T, flash);
}
function resize() { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), cap = Math.sqrt(1.9e6 / (w * h * dpr * dpr)), k = dpr * Math.min(1, cap) * scale; renderer.setPixelRatio(k); renderer.setSize(w, h, false); post.setSize(Math.floor(w * k), Math.floor(h * k)); camera.aspect = w / h; camera.fov = w / h > 1.9 ? 46 : 50; camera.updateProjectionMatrix(); }

// ---------- Obrazovky ----------
const touch = matchMedia('(pointer:coarse)').matches; let wake;
async function goFull() { initAudio(); if (!touch) return; try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await window.screen.orientation?.lock?.('landscape'); } catch {} try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', async () => { if (!document.hidden && playing) try { wake = await navigator.wakeLock?.request('screen'); } catch {} });
let installEv = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEv = e; const b = $('#inst'); if (b) b.hidden = false; }); addEventListener('appinstalled', () => { installEv = null; const b = $('#inst'); if (b) b.hidden = true; });
const quit = () => { net?.close(); location.href = location.pathname; }, TH = '<i class="t"></i>', CO = '<i class="c"></i>';
const purse = () => `<span class="purse">${CO}<b>${save.wallet()}</b>${TH}<b>${save.thimbles()} / 40</b></span>`;
function title() {
  const s = screen(`<div class="scr title"><div><h1>Gombička<br>a Drevko</h1><p class="sub">Dve zabudnuté hračky. Domov sa dostanú len spolu.</p><button class="btn main" id="a">Vytvoriť hru</button><button class="btn" id="b">Pripojiť sa kódom</button><div class="row"><button class="btn txt" id="solo">Vyskúšať sám</button><button class="btn txt" id="inst" hidden>Inštalovať</button></div></div><span class="ver">verzia ${VER}</span></div>`);
  s('#a').onclick = () => { goFull(); pick(false); }; s('#b').onclick = () => { goFull(); joinScreen(); }; s('#solo').onclick = () => { goFull(); pick(true); }; s('#inst').hidden = !installEv; s('#inst').onclick = async () => { const e = installEv; if (!e) return; installEv = null; e.prompt(); await e.userChoice; const b = $('#inst'); if (b) b.hidden = true; };
}
function pick(sl) {
  const s = screen(`<div class="scr pop"><div class="card"><h2>Za koho hráš?</h2><div class="who"><button class="g"><b>Gombička</b><span>Priťahuje, drží, hojdá sa a plachtí</span></button><button class="d"><b>Drevko</b><span>Strieľa, rozbíja a zapína</span></button></div><p>${sl ? 'Postavičky budeš prepínať tlačidlom so šípkami.' : 'V niektorých úlohách si úlohy vymeníte.'}</p><button class="btn txt" id="x">Späť</button></div></div>`);
  const go = (w) => { me = w; if (sl) { solo = true; isHost = true; mapScreen(); } else hostScreen(); }; s('.g').onclick = () => go('g'); s('.d').onclick = () => go('d'); s('#x').onclick = title;
}
const ERR = { 'peer-unavailable': 'Hra s týmto kódom sa nenašla. Skontroluj kód, skúšam to znova.', network: 'Nejde internet. Skontroluj pripojenie.', full: 'V tejto hre už sú dvaja hráči.', 'browser-incompatible': 'Tento prehliadač nepodporuje spojenie. Skús Chrome alebo Safari.' };
function hostScreen() {
  isHost = true; net = new Net(); const s = screen(`<div class="scr pop"><div class="card"><h2>Kód hry</h2><div class="code">·····</div><p id="st">Pripravujem hru</p><button class="btn main" id="sh" hidden>Poslať pozvánku</button><button class="btn txt" id="x">Zrušiť</button></div></div>`);
  net.on.ready = (c) => { const q = s('.code'); if (!q) return; q.textContent = c; s('#st').textContent = `Hráš za ${me === 'g' ? 'Gombičku' : 'Drevka'}. Na druhom telefóne zvoľte Pripojiť sa kódom.`; const u = new URL(location.href); u.search = '?hra=' + c; s('#sh').hidden = false; s('#sh').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Gombička a Drevko', url: u.href }); else { await navigator.clipboard.writeText(u.href); s('#sh').textContent = 'Odkaz skopírovaný'; } } catch {} }; };
  net.on.error = (t) => { const e = s('#st'); if (e && ERR[t]) e.textContent = ERR[t]; }; net.on.data = onData; net.on.lost = () => { const o = chars[other(me)]; o.pull = null; };
  net.on.open = () => { net.send(saveMsg('hello', { you: other(me) })); if (cur) net.send({ t: 'lvl', l: cur.l, id: cur.id, seg: cur.seg, seed: cur.seed, easy: cur.easy, tm: W?.time || 0, run: playing }); }; net.host(); s('#x').onclick = () => { net.close(); net = null; title(); };
}
function joinScreen(code = '', err = '') {
  const s = screen(`<div class="scr pop"><div class="card"><h2>Zadaj kód hry</h2><p class="err">${err}</p><input maxlength="5" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Kód hry" value="${esc(code)}"><button class="btn main" id="ok">Pripojiť sa</button><button class="btn txt" id="x">Späť</button></div></div>`);
  s('#x').onclick = title; const go = () => { goFull(); const c = s('input').value.trim(); if (c.length !== 5) { s('.err').textContent = 'Kód má 5 znakov.'; return; } connect(c); }; s('#ok').onclick = go; s('input').onkeydown = (e) => { if (e.key === 'Enter') go(); };
}
function connect(code) {
  isHost = false; net = new Net(); const s = screen(`<div class="scr pop"><div class="card"><h2>Pripájam sa</h2><p id="st">Hľadám hru ${esc(code).toUpperCase()}</p><button class="btn txt" id="x">Zrušiť</button></div></div>`);
  net.on.error = (t) => { const e = s('#st'); if (e && ERR[t]) e.textContent = ERR[t]; }; net.on.data = onData; net.on.lost = () => {}; net.join(code); s('#x').onclick = () => { net.close(); net = null; title(); };
}
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
function mapScreen() {
  showcase.shop = 0; const cp = save.d.cp, okCp = cp && cp.s > 0 && LEVELS[cp.l], H = isHost;
  const s = screen(`<div class="scr map"><header><h2>Kam pôjdeme?</h2>${purse()}</header>${wrongVer ? '<p class="warn">Telefóny majú rôzne verzie hry. Obnovte stránku na oboch.</p>' : ''}<div class="lv">${LEVELS.map((l, i) => { const o = save.open(i), q = save.level(i); return `<button data-l="${i}" ${o && H ? '' : 'disabled'} class="${o ? '' : 'lock'} ${q.done ? 'done' : ''}" style="--a:#${l.theme.light.bg.toString(16).padStart(6, '0')};--b:#${l.theme.cab[2].toString(16).padStart(6, '0')}"><em>${i + 1}</em><b>${l.name}</b><span>${o ? `${TH}${q.t.length} / 5${q.best ? ' · ' + mmss(q.best) : ''}` : 'Zamknuté'}</span></button>`; }).join('')}</div>
  <footer>${H ? (okCp ? `<button class="btn main" id="go">Pokračovať: ${LEVELS[cp.l].name}</button>` : '') : '<p class="wt">Level vyberá hostiteľ</p>'}<button class="btn" id="shop">Obchod</button>${solo ? '' : '<button class="btn" id="mini">Minihry</button>'}<button class="btn" id="ez" ${H ? '' : 'hidden'}>${save.easy() ? 'Pohodová' : 'Normálna'}</button><button class="btn txt" id="q">Koniec</button></footer></div>`);
  if (H) { ui.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => pickLevel(+b.dataset.l); }); if (okCp) s('#go').onclick = () => pickLevel(cp.l, cp.s, cp.t); s('#ez').onclick = () => { save.easy(save.easy() ? 0 : 1); const e = s('#ez'); e.textContent = save.easy() ? 'Pohodová' : 'Normálna'; toast(save.easy() ? 'Pohodová: nestrácate srdcia' : 'Normálna: tri srdcia'); }; }
  s('#shop').onclick = shopScreen; if (!solo) s('#mini').onclick = miniScreen; s('#q').onclick = quit;
}
function miniScreen() {
  const n = save.thimbles(), s = screen(`<div class="scr pop"><div class="card"><h2>Minihry proti sebe</h2><p>Odomykajú sa striebornými náprstkami. Máte ich ${n}.</p><div class="mini">${GAMES.map((g, i) => `<button class="btn ${n >= g.need ? 'main' : ''}" data-g="${i}" ${n >= g.need && isHost ? '' : 'disabled'}><span><b>${g.name}</b><small>${n >= g.need ? g.text : `Treba ${g.need} náprstkov`}</small></span></button>`).join('')}</div>${isHost ? '' : '<p>Minihru vyberá hostiteľ.</p>'}<button class="btn txt" id="x">Späť</button></div></div>`);
  ui.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => pickLevel(100 + +b.dataset.g); }); s('#x').onclick = mapScreen;
}
let tab = 'hat'; const TABS = { hat: 'Čiapky', col: 'Oblečenie', thr: 'Niť', tr: 'Stopa' };
function shopScreen() {
  showcase.shop = 1; const on = save.d.on[me], s = screen(`<div class="scr shop"><div><header><h2>Obchod</h2>${purse()}</header><nav>${Object.entries(TABS).map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</nav><div class="it">${SHOP.filter((i) => i.slot === tab).map((i) => { const h = save.d.items.includes(i.id), w = on[i.slot] === i.id; return `<button data-i="${i.id}" class="${w ? 'on' : ''}" ${h || save.wallet() >= i.price ? '' : 'disabled'}>${i.c !== undefined ? `<u style="background:${i.c ? '#' + i.c.toString(16).padStart(6, '0') : 'conic-gradient(#ff5a5a,#ffe85a,#5ad07a,#4aa8f0,#b06af0,#ff5a5a)'}"></u>` : ''}<b>${i.name}</b><span>${w ? 'Oblečené' : h ? 'Obliecť' : `${CO}${i.price}`}</span></button>`; }).join('')}</div><button class="btn txt" id="x">Späť</button></div></div>`);
  ui.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { tab = b.dataset.t; shopScreen(); }; }); ui.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { const id = b.dataset.i, it = save.item(id); if (!save.d.items.includes(id)) { if (!save.buy(id)) return; net?.send(saveMsg('sv2')); sfx('good'); } else sfx('coin'); save.wear(me, it.slot, on[it.slot] === id ? null : id); dress(chars[me]); chars[me].anim.wave = 0.9; wear(); shopScreen(); }; }); s('#x').onclick = mapScreen;
}
async function toMap() { if (loading) return; const f = loadScreen('Vraciame sa', 'Zapaľujem svetlá v dielni'); cur = null; playing = false; hud.hidden = true; paused = false; await nextTick(); await titleWorld(f); mapScreen(); }
function pauseMenu() {
  if (paused || !playing || W.won) return; paused = true; const s = screen(`<div class="scr pop"><div class="card"><h2>Pauza</h2>${solo ? '' : `<p>Kód hry: <b>${esc(net?.code || '')}</b></p>`}<button class="btn main" id="a">Hrať ďalej</button><button class="btn" id="m">Zvuk zapnúť alebo vypnúť</button>${isHost ? '<button class="btn" id="mp">Výber levelu</button>' : ''}<button class="btn txt" id="q">Ukončiť hru</button></div></div>`);
  s('#a').onclick = () => { paused = false; ui.innerHTML = ''; }; s('#m').onclick = () => { s('#m').textContent = toggleSound() ? 'Zvuk je zapnutý' : 'Zvuk je vypnutý'; }; if (isHost) s('#mp').onclick = () => { net?.send({ t: 'map' }); toMap(); }; s('#q').onclick = quit;
}
function win() {
  wonShown = true; const id = cur.id, vs = versus(), L = cur.l, t = Math.round(W.time); let n = 0; const iv = setInterval(() => { if (!W || cur?.id !== id) return clearInterval(iv); const p = mine().vis; for (let i = 0; i < 3; i++) burst(new V3(p.x + (Math.random() - 0.5) * 9, p.y + 3 + Math.random() * 3, p.z - 3 - Math.random() * 5), [0xffc845, 0xd8404a, 0x46b3a5, 0xffffff][n % 4], 14, 6); if (++n > 16) clearInterval(iv); }, 260);
  if (!vs) save.done(L, t); else save.bonus(5);
  setTimeout(() => {
    if (cur?.id !== id) return; paused = false; const c = (k) => { const a = W.items.filter((q) => q.k === k); return `${a.filter((q) => q.got).length} / ${a.length}`; }, last = L === LEVELS.length - 1, sc = vs && W.segs.at(-1).s.sc, wn = vs && (sc[0] === sc[1] ? 'Remíza' : sc[0] > sc[1] ? 'Vyhral Drevko' : 'Vyhrala Gombička');
    const s = screen(`<div class="scr pop" style="background:none;align-items:flex-end"><div class="card"><h2>${vs ? wn : last ? 'Konečne doma' : `${defOf(L).name} je za vami!`}</h2><p>${vs ? 'Za minihru dostávate 5 gombíkov.' : defOf(L).end}</p>${vs ? '' : `<p class="res">${CO}<b>${c('c')}</b>${TH}<b>${c('t')}</b><b>${mmss(t)}</b></p>`}${isHost ? `<div class="row">${vs ? '<button class="btn main" id="a">Ešte raz</button>' : last ? '' : '<button class="btn main" id="a">Ďalší level</button>'}<button class="btn" id="m">Výber levelu</button></div>` : '<p>Pokračuje hostiteľ.</p>'}</div></div>`);
    if (isHost) { const a = s('#a'); if (a) a.onclick = () => pickLevel(vs ? L : L + 1); s('#m').onclick = () => { net?.send({ t: 'map' }); toMap(); }; }
  }, vs ? 1200 : 2600);
}

// ---------- Štart ----------
async function titleWorld(f) {
  await buildWorld({ theme: LEVELS[0].theme, segs: [['desk']] }, 5, 0, f); W.items.forEach((i) => { i.got = true; }); chars.g.b.place(0.95, 0, 0); chars.d.b.place(-0.55, 0, -0.1); chars.g.b.yaw = -0.12; chars.d.b.yaw = 0.12; for (const c of Object.values(chars)) { c.local = true; c.b.grounded = true; c.b.inv = 0; c.glide = false; c.hp = 3; c.vis.copy(c.b.p); } mood.boss = false; mood.key = 0;
}
async function boot() {
  const pr = loadScreen('Gombička a Drevko', 'Zapaľujem svetlá v dielni'); try { await Promise.all(['500', '700', '800'].map((w) => document.fonts.load(w + ' 20px "Baloo 2"', 'Aáľščťž'))); } catch {} const ks = Object.keys(bakers); for (const [i, k] of ks.entries()) { TEX[k] = bakers[k](); pr((i + 1) / ks.length * 0.6); await nextTick(); }
  renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(50, 1, 0.3, 420); post = new Post(renderer); if (Q.has('noao')) post.ao = false;
  // teplé prostredie pre odrazy a mäkké svetlo
  const env = new THREE.Scene(), eb = (c, i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); env.add(m); };
  eb(0x8d6a5c, 0.75, 40, 24, 40, 0, 4, 0); eb(0xffc88a, 11, 0.5, 9, 12, 18, 9, 2); eb(0xffa870, 6, 14, 9, 0.5, 0, 9, -18); eb(0xa8c4e8, 2.6, 0.5, 9, 14, -18, 9, 2); eb(0xfff0dc, 2.6, 12, 0.5, 12, 0, 15, 4); eb(0x6b4028, 0.6, 38, 0.5, 38, 0, -7, 0);
  const pg = new THREE.PMREMGenerator(renderer); scene.environment = pg.fromScene(env, 0.03).texture; pg.dispose();
  sun = new THREE.DirectionalLight(0xffcb98, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 75 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.6; rim = new THREE.DirectionalLight(0x8fb4e8, 0.75); rim.position.set(-12, 9, -16); hemi = new THREE.HemisphereLight(0xffe0c0, 0x7a4c3c, 0.5); lamp = new THREE.PointLight(0xffc27a, 0, 17, 1.5); scene.add(sun, sun.target, rim, hemi, lamp);
  initFx(scene); chars.d = new Char('d'); chars.g = new Char('g'); initInput(); if (!Q.has('hq')) { scale = Math.min(1, Math.max(0.5, +localStorage.getItem('gd-q') || 1)); if (scale < 0.72) post.ao = false; } resize(); addEventListener('resize', resize); await titleWorld((k) => pr(0.6 + k * 0.3));
  last = performance.now(); renderer.setAnimationLoop(frame); setInterval(() => { if (!playing && !loading) chars[Math.random() < 0.5 ? 'g' : 'd'].anim.wave = 1.2; }, 3800); ui.innerHTML = ''; const code = Q.get('hra'); if (code) joinScreen(code); else title();
  if (import.meta.env.DEV && Q.has('test')) window.__g = { get W() { return W; }, get cur() { return cur; }, chars, renderer, tick, render, save, pickLevel, defOf, LEVELS, frame, get me() { return me; }, set me(v) { me = v; hudChar(); }, set bot(v) { bot = v; }, get net() { return net; }, get playing() { return playing; }, set solo(v) { solo = v; W.solo = v; }, get solo() { return solo; }, get camYaw() { return camYaw; }, set camYaw(v) { camYaw = v; lookIdle = 0; }, set camPitch(v) { camPitch = v; }, get scale() { return scale; }, waves, shots, post, scene, camera, sun, camSnap: () => camTick(0.016, true), hurt, toMap, makeBot: null };
  if (import.meta.env.DEV && Q.has('test')) window.__g.makeBot = (await import('./bots.js')).makeBot;
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
boot().catch((e) => { console.error(e); screen(`<div class="scr pop"><div class="card"><h2>Hru sa nepodarilo spustiť</h2><p>Tento telefón alebo prehliadač nezvláda 3D grafiku. Skús aktuálny Chrome alebo Safari.</p></div></div>`); });
