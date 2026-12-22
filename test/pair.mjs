// Dve samostatné okná spojené cez internet
import { chromium } from 'playwright-core';
export const URL0 = 'http://localhost:5190/?test&noao';
export async function pair({ w = 360, h = 170, saveA, saveB, url = URL0 } = {}) {
  const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
  const mk = async (n, sv) => {
    const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }), p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    p.on('pageerror', (e) => say(n, 'ERR', e.message, (e.stack || '').split('\n').slice(1, 3).join('|'))); p.on('console', (m) => m.type() === 'error' && say(n, m.text().slice(0, 300)));
    if (sv) await p.addInitScript((s) => { if (!localStorage.getItem('gd-save-1')) localStorage.setItem('gd-save-1', JSON.stringify(s)); }, sv);
    await p.goto(url); await p.waitForFunction(() => window.__g?.makeBot, null, { timeout: 45000 }); return { b, p, n, ev: (f, a) => p.evaluate(f, a), wait: (f, a, t = 25000) => p.waitForFunction(f, a, { timeout: t, polling: 100 }) };
  };
  const [A, B] = await Promise.all([mk('A', saveA), mk('B', saveB)]);
  await A.ev(() => { document.querySelector('#a').click(); document.querySelector('.who .d').click(); }); await A.wait(() => /^[A-Z0-9]{5}$/.test(document.querySelector('.code')?.textContent));
  const code = await A.p.textContent('.code'); await B.ev((c) => { document.querySelector('#b').click(); document.querySelector('#ui input, input').value = c; document.querySelector('#ok').click(); }, code);
  await Promise.all([A, B].map((q) => q.wait(() => !!document.querySelector('.map')))); say('spojené, obaja vidia mapu; hosť hrá za', await B.ev(() => __g.me));
  return { A, B, say, code, end: () => Promise.all([A.b.close(), B.b.close()]), both: (f, a) => Promise.all([A.ev(f, a), B.ev(f, a)]), waitBoth: (f, a, t) => Promise.all([A.wait(f, a, t), B.wait(f, a, t)]) };
}
