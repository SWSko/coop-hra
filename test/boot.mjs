import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
p.on('console', (m) => /boot|rror/.test(m.text()) && console.log(m.text().slice(0, 300))); await p.addInitScript(() => { window.__f = []; let l = performance.now(); const f = () => { const n = performance.now(); if (n - l > 150) window.__f.push([Math.round(l), Math.round(n - l)]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
await p.goto('http://localhost:5190/?test&hq'); await p.waitForFunction(() => window.__g, null, { timeout: 25000 }); await p.waitForTimeout(9000);
console.log('long frames [start,ms]', JSON.stringify(await p.evaluate(() => window.__f)), 'programs', await p.evaluate(() => window.__g.renderer.info.programs.length)); await b.close();
