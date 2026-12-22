import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: process.argv.slice(2) });
const p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
const t0 = Date.now(); await p.goto('http://localhost:5190/?test&hq'); await p.waitForFunction(() => window.__g || document.querySelector('.card h2'), null, { timeout: 25000 }); console.log('boot ms', Date.now() - t0);
console.log(process.argv.slice(2).join(' '), await p.evaluate(async () => { const g = window.__g, r = g.renderer, gl = r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); r.info.autoReset = false; await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); r.info.reset(); const px = new Uint8Array(4); const t = performance.now(); for (let i = 0; i < 3; i++) { g.render(0.016, 1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return JSON.stringify({ ms: (performance.now() - t) / 3, calls: r.info.render.calls / 3, tris: r.info.render.triangles / 3, gpu: gl.getParameter(e.UNMASKED_RENDERER_WEBGL) }); }));
await b.close();
