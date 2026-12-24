// Uložený postup v telefóne. Po spojení sa oba zápisy zlúčia, takže sa nič nestratí.
const KEY = 'gd-save-1', blank = () => ({ v: 1, lv: {}, items: [], on: { d: {}, g: {} }, easy: 0, cp: null });
let D; try { D = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { D = blank(); }
const put = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
const uni = (a = [], b = []) => [...new Set([...a, ...b])].sort((x, y) => x - y);
const L = (i) => (D.lv[i] ||= { c: [], t: [], done: 0, best: 0, r: save.revs?.[i] || 0 });
const PRICE = { hat: 40, col: 30, thr: 25, tr: 60 };
export const SHOP = [
  { id: 'hat-crown', slot: 'hat', name: 'Koruna' }, { id: 'hat-party', slot: 'hat', name: 'Párty čiapka' }, { id: 'hat-flower', slot: 'hat', name: 'Kvet' }, { id: 'hat-wizard', slot: 'hat', name: 'Čarodejník' }, { id: 'hat-chef', slot: 'hat', name: 'Kuchár' }, { id: 'hat-bow', slot: 'hat', name: 'Mašľa' },
  ...[['Modrá', 0x3f7fd0], ['Zelená', 0x4fa35a], ['Fialová', 0x8a5ac8], ['Oranžová', 0xf08a2c], ['Ružová', 0xf07aa8], ['Žltá', 0xf2c22e]].map(([name, c], i) => ({ id: 'col-' + i, slot: 'col', name, c })),
  ...[['Zlatá', 0xffc845], ['Tyrkysová', 0x3fc8c0], ['Fialová', 0xa070f0], ['Biela', 0xffffff]].map(([name, c], i) => ({ id: 'thr-' + i, slot: 'thr', name, c })),
  { id: 'col-gold', slot: 'col', name: 'Zlaté', c: 0xe8a820, hard: 1 }, { id: 'hat-star', slot: 'hat', name: 'Hviezda', hard: 3 }, { id: 'tr-star', slot: 'tr', name: 'Hviezdy', c: 0xfff2a8, hard: 6 }, { id: 'hat-helm', slot: 'hat', name: 'Rytier', hard: 9 },
  { id: 'tr-spark', slot: 'tr', name: 'Iskry', c: 0xffd860 }, { id: 'tr-heart', slot: 'tr', name: 'Srdiečka', c: 0xff6a7a }, { id: 'tr-rainbow', slot: 'tr', name: 'Dúha', c: 0 },
].map((i) => ({ ...i, price: i.hard ? 0 : PRICE[i.slot] }));
const item = (id) => SHOP.find((i) => i.id === id);
export const save = {
  get d() { return D; }, item,
  coins: () => Object.values(D.lv).reduce((s, l) => s + (l.c?.length || 0), 0) + (D.bonus || 0), migrate(revs) { let ch = 0; revs.forEach((r, i) => { const l = D.lv[i]; if (!r) return; if (D.cp?.l === i && D.cp.r !== r) { D.cp = null; ch = 1; } if (!l || l.r === r) return; D.bonus = (D.bonus || 0) + (l.c?.length || 0); D.tb = (D.tb || 0) + (l.t?.length || 0); l.c = []; l.t = []; l.best = 0; l.r = r; ch = 1; }); this.revs = revs; if (ch) put(); }, wallet() { return this.coins() - D.items.reduce((s, i) => s + (item(i)?.price || 0), 0); }, thimbles: () => Math.min(75, Object.values(D.lv).reduce((s, l) => s + (l.t?.length || 0), D.tb || 0)),
  got: (lv, k, i) => { const a = L(lv)[k]; if (!a.includes(i)) { a.push(i); put(); } }, has: (lv, k, i) => L(lv)[k].includes(i), level: L,
  open: (i) => i === 0 || !!D.lv[i - 1]?.done, done(i, t, h) { const l = L(i); l.done = 1; if (h) l.h = 1; l.best = l.best ? Math.min(l.best, t) : t; D.cp = null; put(); },
  check(lvl, seg, t, r) { D.cp = { l: lvl, s: seg, t, r }; put(); }, easy(v) { if (v !== undefined) { D.easy = v; put(); } return D.easy; },
  hard: () => Object.values(D.lv).filter((l) => l.h).length, own(id) { const i = item(id); return D.items.includes(id) || (!!i?.hard && this.hard() >= i.hard); },
  buy(id) { const i = item(id); if (!i || i.hard || D.items.includes(id) || this.wallet() < i.price) return false; D.items.push(id); put(); return true; }, wear(w, slot, id) { if (id) D.on[w][slot] = id; else delete D.on[w][slot]; put(); }, bonus(n) { D.bonus = (D.bonus || 0) + n; put(); },
  // zlúčenie so zápisom spoluhráča
  merge(o) { if (!o || typeof o !== 'object') return; for (const i in o.lv || {}) { if (!(+i >= 0 && +i < 15)) continue; const a = L(i), b = { ...o.lv[i] }; if ((a.r || 0) !== (b.r || 0)) b.c = b.t = b.best = 0; a.c = uni(a.c, Array.isArray(b.c) ? b.c.filter(Number.isInteger) : []); a.t = uni(a.t, Array.isArray(b.t) ? b.t.filter(Number.isInteger) : []); a.done = a.done || b.done ? 1 : 0; if (b.h) a.h = 1; const ts = [a.best, +b.best || 0].filter(Boolean); a.best = ts.length ? Math.min(...ts) : 0; } D.items = [...new Set([...D.items, ...(o.items || []).filter(item)])]; D.bonus = Math.max(D.bonus || 0, +o.bonus || 0); D.tb = Math.max(D.tb || 0, +o.tb || 0); if (o.cp && Number.isInteger(o.cp.l) && (o.cp.r || 0) === (save.revs?.[o.cp.l] || 0) && (!D.cp || o.cp.l > D.cp.l || (o.cp.l === D.cp.l && o.cp.s > D.cp.s))) D.cp = { l: o.cp.l, s: o.cp.s | 0, t: +o.cp.t || 0, r: o.cp.r }; put(); },
};
