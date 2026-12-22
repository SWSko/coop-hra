// Zábery z celej trasy: node test/shots.mjs <priečinok> [čísla]
import { chromium } from 'playwright-core';
const out = process.argv[2], only = process.argv[3]?.split(',').map(Number);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.6 });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 600)); });
await p.goto('http://localhost:5190/?test&hq'); await p.waitForFunction(() => window.__g || document.querySelector('.card h2'), null, { timeout: 25000 }); await p.waitForTimeout(1500);
if (!only || only.includes(0)) await p.screenshot({ path: out + '/s0.png' });
p.setDefaultTimeout(8000); await p.evaluate(() => { document.querySelector('#solo').click(); document.querySelector('.who .g').click(); }); await p.waitForTimeout(500);
const S = [[1, 1, 0, 1, 0], [2, 0, 0, -11, 0], [3, 0, 0, -20, 0], [4, 0, 0, -43, 0], [5, 0, 9.4, -57, 0], [6, 3.8, 9.4, -64, 0], [7, 3.8, 9.4, -78, 0.4], [8, 0, 9.4, -94, 0], [9, 2, 9.4, -101, 0], [10, 0.6, 0, 0, 2.7]];
for (const [n, x, y, z, yaw] of S) { if (only && !only.includes(n)) continue;
  await p.evaluate(([n, x, y, z, yaw]) => { const g = window.__g; g.bot = true; const c = g.chars.g, d = g.chars.d; c.b.place(x, y, z); d.b.place(x + (n > 5 && n < 8 ? -7 : -1.6), y, z - 1.2); if (n === 3) { g.W.nails[0] = g.W.nails[1] = 1; } if (n === 4) { g.W.de[0] = 1; g.W.dl[0] = 1; g.W.de[1] = 0.6; g.W.bridge = 1; } if (n === 8) g.W.open = g.W.door = 0.001; if (n === 9) { g.W.door = g.W.open = 1; g.W.boss.st = 'tired'; g.W.boss.jaw = 0.8; } for (let i = 0; i < 20; i++) g.tick(1 / 60); g.camYaw = yaw; g.camSnap(); }, [n, x, y, z, yaw]);
  await p.waitForTimeout(500); await p.evaluate((y) => { window.__g.camYaw = y; window.__g.camSnap(); }, yaw); await p.waitForTimeout(100); await p.screenshot({ path: `${out}/s${n}.png` }); }
console.log(await p.evaluate(async () => { const g = window.__g, i = g.renderer.info; let n = 0; const t = performance.now(); await new Promise((r) => { const f = () => { n++; performance.now() - t > 2000 ? r() : requestAnimationFrame(f); }; f(); }); const gl = g.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return JSON.stringify({ fps: n / 2, geos: i.memory.geometries, tex: i.memory.textures, gpu: e && gl.getParameter(e.UNMASKED_RENDERER_WEBGL) }); }));
await b.close();
