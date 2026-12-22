// Spojenie telefónov cez WebRTC (PeerJS). Hostiteľ počíta svet, každý si počíta vlastnú postavičku.
import { Peer } from 'peerjs';
const PRE = 'gombicka-drevko-1-', ABC = 'ABCDEFGHJKLMNPRSTUVXYZ23456789';
export class Net {
  constructor() { this.on = {}; this.conn = null; this.open = false; this.closed = false; }
  emit(k, ...a) { this.on[k]?.(...a); }
  host() {
    this.isHost = true; this.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => ABC[b % ABC.length]).join(''); this.start(PRE + this.code);
    this.peer.on('open', () => this.emit('ready', this.code)); this.peer.on('connection', (c) => { if (this.open && this.conn?.open && Date.now() - this.last < 4000) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }); return; } this.conn?.close(); this.bind(c); });
  }
  join(code) { this.isHost = false; this.code = code.toUpperCase().trim(); this.start(); this.peer.on('open', () => this.dial()); }
  dial() { if (this.closed || !this.peer || this.peer.destroyed) return; if (this.peer.disconnected) { this.peer.reconnect(); this.retry(); return; } this.bind(this.peer.connect(PRE + this.code, { reliable: true })); }
  retry(ms = 2500) { clearTimeout(this.rt); this.rt = setTimeout(() => { if (!this.isHost && !this.open) this.dial(); }, ms); }
  start(id) {
    this.peer = id ? new Peer(id) : new Peer(); this.last = Date.now();
    this.peer.on('disconnected', () => { if (!this.closed) setTimeout(() => { if (!this.closed && !this.peer.destroyed && this.peer.disconnected) this.peer.reconnect(); }, 1500); });
    this.peer.on('error', (e) => { this.emit('error', e.type); if (e.type === 'peer-unavailable') this.retry(); });
    this.hb = setInterval(() => { if (this.open) { this.send({ t: 'h' }); if (Date.now() - this.last > 7000) this.drop(this.conn); } }, 2000);
  }
  bind(c) {
    this.conn = c; this.last = Date.now();
    c.on('open', () => { if (this.conn !== c) return; this.open = true; this.last = Date.now(); this.emit('open'); });
    c.on('data', (m) => { if (this.conn !== c || !m || typeof m !== 'object') return; this.last = Date.now(); if (m.t === 'full') { this.emit('error', 'full'); this.closed = true; return; } if (m.t !== 'h') this.emit('data', m); });
    c.on('close', () => this.drop(c)); c.on('error', () => this.drop(c)); if (!this.isHost) this.retry(8000);
  }
  drop(c) { if (this.conn !== c) return; const was = this.open; this.open = false; this.conn = null; try { c?.close(); } catch {} if (was) this.emit('lost'); if (!this.isHost) this.retry(1200); }
  send(m) { if (this.open && this.conn?.open) this.conn.send(m); }
  close() { this.closed = true; clearInterval(this.hb); clearTimeout(this.rt); this.peer?.destroy(); this.open = false; }
}
