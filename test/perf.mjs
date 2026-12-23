// Výkon: node test/perf.mjs <level 0-14> — čas snímky v každom úseku pri rozlíšení telefónu
import { chromium } from 'playwright-core';
const lv = +(process.argv[2] || 0), b = await chromium.launch({ channel: 'chrome', headless: !process.argv.includes('okno'), args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5190/?test'); await p.waitForFunction(() => window.__g, null, { timeout: 45000 });
await p.evaluate(() => { document.querySelector('#solo').click(); document.querySelector('.who .g').click(); }); await p.evaluate((l) => __g.pickLevel(l), lv); await p.waitForFunction(() => __g.playing, null, { timeout: 60000 });
console.log('L' + (lv + 1), await p.evaluate(async () => {
  const g = __g, W = g.W, r = []; for (let i = 0; i < W.segs.length; i++) {
    const s = W.segs[i]; W.solveTo(i); for (const [w, x] of [['g', 1], ['d', -1]]) g.chars[w].b.place(x, s.y0, s.z0 - 3); await new Promise((f) => setTimeout(f, 500)); g.camSnap();
    const t = performance.now(); let n = 0, mx = 0, l = t; while (performance.now() - t < 1500) { await new Promise(requestAnimationFrame); const q = performance.now(); mx = Math.max(mx, q - l); l = q; n++; }
    g.renderer.info.autoReset = false; g.renderer.info.reset(); g.render(0, 1); const I = g.renderer.info.render; r.push(`${s.type} ${((l - t) / n).toFixed(1)}ms max${mx.toFixed(0)} dc${I.calls} ${(I.triangles / 1000).toFixed(0)}k s${g.scale.toFixed(2)}`); g.renderer.info.autoReset = true;
  } return r.join('\n');
})); await b.close();
