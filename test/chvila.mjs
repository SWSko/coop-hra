// Zábery z bežiacej hry s automatickými hráčmi: node test/chvila.mjs <priečinok> <level 0-10> <úsek> [sekundy,oddelené]
import { chromium } from 'playwright-core';
const [out, lv, seg, ts = '4,9'] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 500)));
await p.goto('http://localhost:5190/?test&hq'); await p.waitForFunction(() => window.__g?.makeBot, null, { timeout: 45000 }); await p.evaluate(([l, s]) => { document.querySelector('#solo').click(); document.querySelector('.who .g').click(); __g.pickLevel(l, s); }, [+lv, +seg]); await p.waitForFunction(() => __g.playing, null, { timeout: 60000 });
await p.evaluate(() => { const g = __g; g.bot = true; g.solo = false; g.D = g.makeBot(g, 'd'); g.G = g.makeBot(g, 'g'); g.run = (s) => { for (let i = 0; i < s * 60; i++) { g.D.next(); g.G.next(); g.tick(1 / 60); if (i > s * 60 - 90) g.render(1 / 60, 1); } g.camSnap(); g.render(0, 1) }; });
let t = 0; for (const q of ts.split(',').map(Number)) { await p.evaluate((d) => __g.run(d), q - t); t = q; await p.waitForTimeout(60); await p.screenshot({ path: `${out}/C${lv}_${seg}_${q}.png` }); } await b.close();
