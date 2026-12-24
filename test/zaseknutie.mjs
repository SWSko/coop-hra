// Sieť vynechá presne na konci úlohy: hosť musí skončiť za prekážkou. node test/zaseknutie.mjs <level> <úsek>
import { pair } from './pair.mjs';
const [lv, seg] = process.argv.slice(2).map(Number), P = await pair(), { A, B, say } = P; try {
  await A.ev(([l, f]) => __g.pickLevel(l, f), [lv, seg]); await P.waitBoth(() => __g.playing, null, 150000);
  await P.both(() => { const it = __g.makeBot(__g, __g.me, false); window.__bot = () => { if (!window.__stoj) it.next(); }; });
  await P.waitBoth((i) => __g.W.segs[i].s.cgo, seg, 60000); await P.both(() => { window.__stoj = 1; const i = __g.chars[__g.me].input; i.x = i.z = 0; i.act = i.jump = i.held = false; });
  await B.ev(() => { const W = __g.W, u = W.unpack.bind(W); window.__ticho = 1; W.unpack = (m) => { if (!window.__ticho) u(m); }; });
  const st = (t) => B.ev((i) => JSON.stringify({ z: +(__g.chars[__g.me].b.p.z - __g.W.segs[i].z0).toFixed(1), cx: __g.W.segs[i].s.cx, cr: __g.W.segs[i].s.cr }), seg).then((r) => say(t, r)); await st('pred'); await A.ev((i) => { const s = __g.W.segs[i]; s.solve(s.s); }, seg); await A.p.waitForTimeout(500); await st('ticho'); await A.p.waitForTimeout(2500); await B.ev(() => { window.__ticho = 0; }); for (let q = 0; q < 6; q++) { await st('po'); await B.p.waitForTimeout(60); } await B.p.waitForTimeout(1500);
  const z = await B.ev((i) => ({ z: +(__g.chars[__g.me].b.p.z - __g.W.segs[i].z0).toFixed(1), cx: __g.W.segs[i].s.cx }), seg); say(z.z < -23 && z.cx >= 1 ? 'OK' : 'ZASEKNUTÝ', JSON.stringify(z)); } catch (e) { say('ZLYHALO', e.message.split('\n')[0]); } await P.end();
