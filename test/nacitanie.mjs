// Výpadok spojenia počas načítania levelu: obaja sa musia aj tak dostať do hry. node test/nacitanie.mjs
import { pair } from './pair.mjs';
for (const kto of ['hosť', 'hostiteľ']) { const P = await pair(), { A, B, say } = P; try {
  // spojenie padne tesne po poslaní levelu a vráti sa, až keď má jeden telefón dávno načítané
  await A.ev(() => __g.pickLevel(0, 0)); await P.waitBoth(() => __g.cur?.l === 0, null, 20000); await (kto === 'hosť' ? B : A).ev(() => { const n = __g.net, s = n.send.bind(n); n.send = (m) => { if (!window.__zahod && (m.t === 'rdy' || m.t === 'go')) { window.__zahod = 1; n.conn?.close(); return; } s(m); }; });
  await P.waitBoth(() => __g.playing, null, 60000); say('OK, stratená správa od:', kto); } catch (e) { say('ZASEKNUTÉ, stratená správa od:', kto, e.message.split('\n')[0]); } await P.end(); }
