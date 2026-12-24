// Dvaja automatickí hráči cez internet: node test/net.mjs <level 0-14> [od] [po] [vypadok]
import { pair } from './pair.mjs';
const [lv, from = 0, to = 99] = process.argv.slice(2, 5).map(Number), cutOn = process.argv.includes('vypadok'), P = await pair(), { A, B, say } = P;
try {
  await A.ev(([l, f]) => __g.pickLevel(l, f), [lv, from]); await P.waitBoth(() => __g.playing, null, 150000); say('hrajú');
  await P.both((to) => { const it = __g.makeBot(__g, __g.me, false); window.__bot = () => { if (window.__done) return; try { if (it.next().done || __g.W.segAt(__g.chars[__g.me].b.p.z).i > to) window.__done = true; } catch (e) { window.__err = e.message; window.__done = true; } }; }, to);
  const st = (q) => q.ev(() => ({ s: __g.chars[__g.me].stage, e: window.__err, d: !!window.__done, won: __g.W.won, open: __g.net.open, c: document.querySelector('#coins').textContent.trim(), hp: __g.chars.d.hp + '/' + __g.chars.g.hp, b: (() => { const q = __g.W.segAt(__g.chars[__g.me].b.p.z); return q.boss ? 'boss ' + q.s.hp : ''; })() }));
  let cut = !cutOn, last = '', t0 = Date.now(); for (;;) {
    const [a, c] = await Promise.all([st(A), st(B)]), l = `D ${a.s} | G ${c.s} | zber ${a.c} vs ${c.c} | srdcia ${a.hp} vs ${c.hp} | ${a.b} ${c.b}`; if (l.replace(/zber.*/, '') !== last) { say(l); last = l.replace(/zber.*/, ''); }
    if (a.e || c.e) { say('CHYBA', a.e, c.e); break; }
    if (!cut && Date.now() - t0 > 15000) { cut = true; await B.ev(() => __g.net.conn.close()); await B.p.waitForTimeout(300); say('VÝPADOK, spojené:', (await st(B)).open); await B.wait(() => __g.net.open); say('znova spojené'); }
    if (a.won && c.won) { say('VÝHRA na oboch', a.c, '|', c.c); break; } if (a.d && c.d) { say('ÚSEKY HOTOVÉ na oboch', a.c, '|', c.c); break; } if (Date.now() - t0 > 1100000) { say('ČAS VYPRŠAL'); break; } await A.p.waitForTimeout(500);
  }
} catch (e) { say('ZLYHALO', e.message.split('\n')[0]); } await P.end();
