import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.on('console', (m) => /boot|rror/.test(m.text()) && console.log(m.text().slice(0, 400))); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5190/?test&hq'); await p.waitForFunction(() => window.__g || document.querySelector('.card h2'), null, { timeout: 25000 });
console.log(await p.evaluate(async () => {
  const g = window.__g, r = g.renderer, gl = r.getContext(), px = new Uint8Array(4), out = {}; r.setAnimationLoop(null); r.info.autoReset = false;
  const m = (n) => { g.render(0.016, 1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); r.info.reset(); const t = performance.now(); for (let i = 0; i < 6; i++) { g.render(0.016, 1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } out[n] = [Math.round((performance.now() - t) / 6), r.info.render.calls / 6 | 0, r.info.render.triangles / 6 | 0]; };
  m('all'); g.post.ao = false; m('no ao'); r.shadowMap.autoUpdate = false; m('+no shadow update'); 
  const P = g.post.pass; g.post.pass = function (q, t) { if (t === null) P.call(this, q, t); }; m('+no post'); g.post.pass = P;
  g.scene.overrideMaterial = null; const V = []; g.scene.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) V.push(o); }); const old = V.map((o) => o.material); const Basic = V[0].material.constructor; V.forEach((o) => { o.material = g.__b ||= new (Object.getPrototypeOf(Basic) && Basic)({ color: 0x888888 }); }); m('+plain mat'); V.forEach((o, i) => { o.material = old[i]; });
  const by = {}; g.scene.traverse((o) => { if (o.isMesh) { let t = o; while (t.parent && t.parent !== g.scene) t = t.parent; const k = g.scene.children.indexOf(t); by[k] ||= [0, 0]; by[k][0]++; by[k][1] += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3 * (o.count || 1) | 0; } }); out.groups = by; return JSON.stringify(out); }));
await b.close();
