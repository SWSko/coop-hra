// Minihry a záver príbehu cez internet: node test/mininet.mjs [103 104 105 zaver]
import { pair } from './pair.mjs';
const ids = process.argv.slice(2), P = await pair(), { A, say } = P;
try {
  for (const id of ids.length ? ids : ['103', '104', '105', 'zaver']) {
    const z = id === 'zaver', l = z ? 14 : +id; await A.ev(([l, s]) => __g.pickLevel(l, s), [l, z ? 10 : 0]); await P.waitBoth((l) => __g.playing && __g.cur?.l === l, l, 40000);
    if (z) await A.ev(() => { __g.W.won = true; });
    else await P.both(() => { clearInterval(window.__iv); window.__err = ''; const it = __g.makeBot(__g, __g.me, false); window.__bot = () => { try { if (!__g.W.won) it.next(); } catch (e) { window.__err = e.message; } }; });
    await P.waitBoth(() => __g.W.won, null, 150000); await P.waitBoth(() => !!document.querySelector('.card h2'), null, 40000); say(id, JSON.stringify(await P.both(() => ({ sc: __g.W.segs.at(-1).s.sc, karta: document.querySelector('.card h2').textContent, chyba: window.__err || '' }))));
  }
} catch (e) { say('ZLYHALO', e.message.split('\n')[0], JSON.stringify(await P.both(() => ({ hra: __g.playing, l: __g.cur?.l, won: __g.W?.won, ui: document.querySelector('#ui').innerText.slice(0, 80) })))); } await P.end();
