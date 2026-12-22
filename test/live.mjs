// Dvaja hráči sa spoja na verejnej adrese hry: node test/live.mjs <adresa>
import { chromium } from 'playwright-core';
const U = process.argv[2], b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const mk = async (u) => { const p = await (await b.newContext({ viewport: { width: 480, height: 222 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('response', (r) => r.status() >= 400 && console.log(r.status(), r.url())); await p.goto(u); await p.waitForSelector('#solo, input', { timeout: 30000 }); return p; };
const A = await mk(U); await A.evaluate(() => { document.querySelector('#a').click(); document.querySelector('.who .d').click(); }); await A.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('.code')?.textContent), null, { timeout: 12000 });
const B = await mk(U + '?hra=' + await A.textContent('.code')); await B.evaluate(() => document.querySelector('#ok').click()); await Promise.all([A, B].map((p) => p.waitForSelector('#hud:not([hidden])', { timeout: 15000 }))); await B.waitForTimeout(1500);
console.log('spojené na verejnej adrese, stav:', JSON.stringify(await B.textContent('#net'))); await b.close();
