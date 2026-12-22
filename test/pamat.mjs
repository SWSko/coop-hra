// Únik pamäte: striedanie levelov, počty musia zostať rovnaké
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] }), p = await b.newPage({ viewport: { width: 320, height: 160 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5190/?test&noao'); await p.waitForFunction(() => window.__g, null, { timeout: 45000 }); await p.evaluate(() => { document.querySelector('#solo').click(); document.querySelector('.who .g').click(); });
for (const l of [0, 1, 0, 1, 0, 1]) { const t = Date.now(); await p.evaluate((n) => __g.pickLevel(n), l); await p.waitForFunction((n) => __g.playing && __g.cur.l === n, l, { timeout: 40000 }); await p.waitForTimeout(400); console.log('L' + (l + 1), Date.now() - t, 'ms', await p.evaluate(() => { gc(); const i = __g.renderer.info, m = i.memory; return `geo ${m.geometries} tex ${m.textures} prog ${i.programs.length} heap ${(performance.memory.usedJSHeapSize / 1e6) | 0} MB deti ${__g.scene.children.length}`; })); }
await b.close();
