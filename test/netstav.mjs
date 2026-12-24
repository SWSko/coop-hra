// Priebeh jedného úseku cez sieť, každé dve sekundy stav a polohy: node test/netstav.mjs <level> <úsek> [sekúnd]
import { pair } from './pair.mjs';
const [lv, seg, sek = 60] = process.argv.slice(2).map(Number), P = await pair(), { A, say } = P;
try {
  await A.ev(([l, f]) => __g.pickLevel(l, f), [lv, seg]); await P.waitBoth(() => __g.playing, null, 40000);
  await P.both((to) => { const it = __g.makeBot(__g, __g.me, false); window.__bot = () => { if (window.__done) return; try { if (it.next().done || __g.W.segAt(__g.chars[__g.me].b.p.z).i > to) window.__done = true; } catch (e) { window.__err = e.message; window.__done = true; } }; }, seg);
  const st = (q) => q.ev((i) => { const g = __g, s = g.W.segs[i], f = (v) => v.map((x) => +x.toFixed(1)).join(' '); return { e: window.__err, d: !!window.__done, t: ['d', 'g'].map((w) => { const c = g.chars[w], b = c.b; return w + ' ' + f([b.p.x, b.p.y - s.y0, b.p.z - s.z0]) + (c.dead ? ' mŕtvy' : '') + (b.grounded ? '' : ' vzduch'); }).join(' | '), s: JSON.stringify(s.s, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)).slice(0, 260) }; }, seg);
  const t0 = Date.now(); while (Date.now() - t0 < sek * 1000) { const [a, c] = await Promise.all([st(P.A), st(P.B)]); say(a.t, a.s); say('  hosť', c.t); if (a.e || c.e) { say('CHYBA', a.e, c.e); break; } if (a.d && c.d) { say('HOTOVO'); break; } await P.A.p.waitForTimeout(2000); }
} catch (e) { say('ZLYHALO', e.message.split('\n')[0]); } await P.end();
