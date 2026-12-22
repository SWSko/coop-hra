// Automatickí hráči. Beží v stránke; who = 'd' | 'g'. Každý yield = jeden fyzikálny krok.
window.makeBot = (who) => {
  const g = window.__g, c = g.chars[who], L = g.level, i = c.input, T = 9.4, W = () => g.W; c.stage = 'start';
  const stop = () => { i.x = i.z = 0; };
  const steer = (x, z) => { const dx = x - c.b.p.x, dz = z - c.b.p.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1, l / 0.5); i.x = dx / l * k; i.z = dz / l * k; return l; };
  const wait = function* (f, n = 3600) { while (!f()) { if (n-- < 0) throw new Error(who + ' čakanie: ' + c.stage + ' poz ' + c.b.p.toArray().map((v) => v.toFixed(1))); yield; } };
  const hop = function* () { i.jump = i.held = true; yield; for (let k = 0; k < 14; k++) yield; };
  const go = function* (x, z, e = 0.35, n = 900) { let st = 0; while (steer(x, z) > e) { if (n-- < 0) throw new Error(who + ' chôdza: ' + c.stage + ' poz ' + c.b.p.toArray().map((v) => v.toFixed(1))); const v = Math.hypot(c.b.v.x, c.b.v.z); st = v < 1.2 && c.b.grounded ? st + 1 : 0; if (st > 8) { i.jump = i.held = true; yield; for (let k = 0; k < 20; k++) { steer(x, z); yield; } i.jump = true; st = 0; } yield; } stop(); };
  const leap = function* (x, z) { i.jump = i.held = true; steer(x, z); yield; for (let k = 0; k < 22; k++) { steer(x, z); yield; } i.jump = true; yield; let n = 200; while (!c.b.grounded && n--) { steer(x, z); yield; } stop(); };
  const act = function* (n = 3) { i.act = true; for (let k = 0; k < n; k++) yield; i.act = false; yield; };
  const cam = () => { g.camYaw = 0; };
  const boss = function* () {
    let n = 60 * 150; while (W().boss.st !== 'dead') {
      if (n-- < 0) throw new Error('boss trvá príliš dlho hp ' + W().boss.hp); if (g.me === who) g.camYaw = Math.atan2(c.b.p.x - W().boss.x, c.b.p.z - W().boss.z);
      const B = W().boss, dx = c.b.p.x - B.x, dz = c.b.p.z - B.z, d = Math.hypot(dx, dz) || 1, cx = c.b.p.x, cz = c.b.p.z + 112, r = Math.hypot(cx, cz);
      if (r > 11) { i.x = -cx / r; i.z = -cz / r; } else if (d < 5.5) { i.x = dx / d; i.z = dz / d; } else stop();
      const w = g.waves.find((q) => { const e = Math.hypot(c.b.p.x - q.x, c.b.p.z - q.z) - q.r; return e > 0 && e < 2; }); if (w && c.b.grounded) { i.jump = i.held = true; }
      if (who === 'g') i.act = B.st === 'tired' && (c.pull === 'bh' || !i.act); else i.act = B.st === 'tired' && B.jaw > 0.65 && !i.act; yield; }
    stop(); i.act = false; c.stage = 'hotovo';
  };
  const x = who === 'd' ? -1.2 : 1.2;
  const run = function* () {
    cam(); yield* wait(() => c.b.grounded); c.stage = 'stôl'; yield* go(x, -3); yield* go(x, -10.5); yield* leap(x * 3, -13.4); if (c.b.p.y < 2) { yield* go(x * 3, -13.6); } yield* go(x * 1.5, -17); 
    if (who === 'd') {
      c.stage = 'klince'; yield* go(1, -20.8); for (let k = 0; k < 3; k++) { let n = 0; while (W().nails.reduce((a, b) => a + b) <= k) { if (n++ > 20) throw new Error('klinec nejde ' + W().nails); yield* act(); for (let q = 0; q < 40; q++) yield; } }
      c.stage = 'most'; yield* wait(() => W().bridge >= 1, 7200); yield* go(3.7, -21); yield* go(3.7, -40); c.stage = 'zásuvky'; yield* go(-1.5, -44);
      while (!W().dl.every(Boolean)) { if (c.tg) yield* act(); yield; }
    } else {
      c.stage = 'hojdanie'; yield* go(-2.4, -20.6); yield* wait(() => W().nails.every(Boolean), 7200); let tries = 0;
      while (c.b.p.z > -38.2 || !c.b.grounded) { if (c.dead) { yield* wait(() => !c.dead && c.b.grounded); if (++tries > 4) throw new Error('hojdanie zlyhalo'); yield* go(-2.4, -20.6); }
        i.x = Math.max(-1, Math.min(1, (-2.4 - c.b.p.x))) * 0.5; i.z = -1; if (c.b.grounded && c.b.p.z < -21.2 && c.b.p.z > -23) { i.jump = i.held = true; }
        if (!c.rope) i.act = !!(c.tg && c.tg.kind === 'swing' && c.tg.pos.z < c.b.p.z - 1.5 && !i.act); else i.act = !(c.b.p.z < c.rope.z - 2.2 && c.b.v.y > 1.5); yield; }
      i.act = false; c.tries = tries; c.stage = 'most'; yield* go(4.4, -40.5); while (W().bridge < 1) { i.act = !!(c.pull || (c.tg && c.tg.id === 'bridge')); yield; } i.act = false; yield; c.stage = 'zásuvky';
      for (const [k, X] of [[0, -4], [1, 1], [2, 4.2]]) { yield* go(X, -45.5); let n = 0; while (!W().dl[k]) { i.act = !!(c.pull || (c.tg && c.tg.id === 'dr' + k)); if (n++ > 1500) throw new Error('zásuvka ' + k + ' tg ' + c.tg?.id); yield; } i.act = false; yield; yield; }
    }
    c.stage = 'lezenie'; const off = who === 'd' ? -0.5 : 0.7; for (let q = 0; q < (who === 'd' ? 5 : 110); q++) yield; let t = 0;
    while (c.b.p.y < T - 0.1) { if (t++ > 6) throw new Error(who + ' nevyliezol ' + c.b.p.toArray()); yield* go(-4.6 + off, -47.4); if (c.b.p.y > 1) continue; yield* leap(-4.6 + off, -50.9); if (c.b.p.y < 2) continue; yield* leap(off, -50.9); if (c.b.p.y < 4) continue; yield* leap(4.6 + off * 0.5, -50.9); if (c.b.p.y < 6) continue; yield* leap(4 + off, -55); }
    c.stage = 'brány'; const lx = who === 'd' ? -3.8 : 3.8; yield* go(lx * 0.6, -57); yield* go(lx, -59.4); yield* go(lx, -63); c.laneIn = true;
    const o = g.chars[who === 'd' ? 'g' : 'd'];
    if (who === 'd') {
      c.stage = 'závažie'; yield* wait(() => W().weight > 0.9, 7200); yield* go(lx, -70); c.stage = 'vrtuľa 1'; while (o.b.p.z > -74.5) { if (c.tg?.id === 'f0' && o.b.p.z < -67.5) yield* act(); yield; }
      c.stage = 'výťah'; yield* go(lx, -75); yield* wait(() => W().lift > 0.95, 7200); yield* leap(lx, -81); if (c.b.p.y < T - 0.5) throw new Error('výťah minul ' + c.b.p.toArray()); yield* go(lx, -82); yield* leap(lx, -87.5); if (c.b.p.y < T - 0.5) throw new Error('za výťah nedoskočil ' + c.b.p.toArray()); c.stage = 'vrtuľa 2'; while (o.b.p.z > -91.6) { if (c.tg?.id === 'f1' && o.b.p.z < -84) yield* act(); yield; }
    } else {
      c.stage = 'závažie'; yield* go(lx, -65); while (o.b.p.z > -68.6) { i.act = !!(c.pull || c.tg?.id === 'w'); yield; } i.act = false; yield; c.stage = 'vrtuľa 1'; yield* go(lx, -69.6); yield* wait(() => W().pin[0] > 3, 7200); yield* go(lx, -76.5);
      c.stage = 'výťah'; yield* go(lx, -80); while (o.b.p.z > -86.2 || !o.b.grounded) { i.act = !!(c.pull || c.tg?.id === 'l'); yield; } i.act = false; yield; c.stage = 'vrtuľa 2'; yield* go(lx, -86.8); yield* wait(() => W().pin[1] > 3, 7200); yield* go(lx, -93);
    }
    c.stage = 'tlačidlá'; yield* go(lx, -95, 0.4); yield* wait(() => W().door >= 0.95, 7200); c.stage = 'aréna'; yield* go(x, -96.6); yield* go(x * 3, -104, 0.6); c.stage = 'boss'; yield* boss();
  };
  return run();
};
