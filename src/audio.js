// Zvuky aj hudba sa syntetizujú, žiadne súbory.
let ac, master, music, rev, on = true, timer;
export function initAudio() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.8;
    const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    rev = ac.createConvolver(); const n = ac.sampleRate * 1.6, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } rev.buffer = b; const rg = ac.createGain(); rg.gain.value = 0.35; rev.connect(rg); rg.connect(master);
    music = ac.createGain(); music.gain.value = 0.5; music.connect(master); music.connect(rev); play();
  } catch { ac = null; }
}
document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); });
export function toggleSound() { on = !on; if (master) master.gain.value = on ? 0.8 : 0; return on; }
function tone(f, t, d, v, type = 'sine', out = master, f2) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.03); }
function noise(t, d, v, f, q = 1, type = 'bandpass') { const n = Math.ceil(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(); s.buffer = b; const l = ac.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; const g = ac.createGain(); g.gain.value = v; s.connect(l); l.connect(g); g.connect(master); s.start(t); }
const FX = {
  jump: (t) => tone(300, t, 0.16, 0.13, 'triangle', master, 620), jump2: (t) => { tone(430, t, 0.18, 0.13, 'triangle', master, 900); noise(t, 0.12, 0.08, 3000); },
  land: (t) => { noise(t, 0.12, 0.35, 260, 0.8, 'lowpass'); tone(140, t, 0.1, 0.14, 'sine', master, 70); }, step: (t) => noise(t, 0.035, 0.09, 900 + Math.random() * 500, 2),
  shot: (t) => { noise(t, 0.09, 0.4, 1800, 0.7); tone(700, t, 0.08, 0.1, 'square', master, 180); }, nail: (t) => { tone(1900, t, 0.22, 0.12, 'triangle'); tone(2900, t, 0.14, 0.06); noise(t, 0.05, 0.5, 700); },
  thread: (t) => { tone(500, t, 0.2, 0.1, 'sawtooth', rev, 1300); noise(t, 0.14, 0.16, 4200, 2); }, release: (t) => tone(900, t, 0.12, 0.07, 'triangle', master, 420),
  coin: (t) => [1318, 1760, 2637].forEach((f, i) => tone(f, t + i * 0.055, 0.35, 0.09, 'sine', rev)), coin2: (t) => tone(1318, t, 0.3, 0.1),
  hit: (t) => { noise(t, 0.2, 0.6, 400, 0.7); tone(220, t, 0.3, 0.2, 'square', master, 70); }, thud: (t) => { tone(95, t, 0.45, 0.6, 'sine', master, 32); noise(t, 0.25, 0.5, 200, 0.6, 'lowpass'); },
  good: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.5, 0.12, 'triangle', rev)), win: (t) => [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, t + i * 0.13, 0.9, 0.16, 'triangle', rev); tone(f / 2, t + i * 0.13, 0.6, 0.08); }),
  roar: (t) => { tone(150, t, 1.3, 0.4, 'sawtooth', rev, 48); tone(95, t + 0.05, 1.2, 0.4, 'square', master, 40); noise(t, 1.1, 0.5, 340, 0.6, 'lowpass'); }, ping: (t) => { tone(1568, t, 0.35, 0.14, 'sine', rev); tone(2093, t + 0.11, 0.5, 0.12, 'sine', rev); }, boing: (t) => { tone(170, t, 0.32, 0.26, 'triangle', master, 640); tone(340, t + 0.03, 0.24, 0.1, 'sine', rev, 1100); },
  splash: (t) => { noise(t, 0.5, 0.45, 1100, 0.5); noise(t + 0.05, 0.6, 0.3, 380, 0.6, 'lowpass'); [620, 880, 740].forEach((f, i) => tone(f, t + 0.12 + i * 0.07, 0.12, 0.05, 'sine', rev, f * 1.6)); },
  poof: (t) => { noise(t, 0.3, 0.25, 700); tone(500, t, 0.3, 0.1, 'sine', master, 160); }, no: (t) => tone(200, t, 0.1, 0.08, 'square'), love: (t) => [784, 988].forEach((f, i) => tone(f, t + i * 0.1, 0.4, 0.1, 'sine', rev)), creak: (t) => tone(120, t, 0.25, 0.07, 'sawtooth', master, 210),
};
export function sfx(n) { if (ac && on && ac.state === 'running') FX[n]?.(ac.currentTime + 0.002); }
export const mood = { boss: false, key: 0 };
function play() {
  const ch = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17], [4, 7, 11, 14], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]], bs = [[9, 12, 16, 21], [5, 9, 12, 17], [2, 5, 9, 14], [4, 8, 11, 16]];
  const KEY = [0, 5, 2, -3, 7, -5, 4, -2, -4, 3, 6, 1, 8, -6, 5], hz = (n) => 261.63 * 2 ** ((n + KEY[mood.key % 15]) / 12); let step = 0, next = ac.currentTime + 0.2;
  const mel = [7, null, 4, 7, null, 11, 9, null, 7, 4, null, 2, 4, null, null, 0, null, 2, 4, 7, null, 9, 7, null];
  timer = setInterval(() => {
    if (ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) {
      const B = mood.boss, C = B ? bs : ch, bar = Math.floor(step / 6) % C.length, c = C[bar], k = step % 6, d = B ? 0.17 : [0.235, 0.21, 0.2, 0.26, 0.195, 0.29, 0.185, 0.27, 0.3, 0.225, 0.18, 0.28, 0.175, 0.24, 0.215][mood.key % 15];
      if (k === 0) { tone(hz(c[0] - 24), next, 1.1, 0.24, 'triangle', music); if (B) tone(60, next, 0.18, 0.5, 'sine', music, 35); } if (B && k === 3) tone(hz(c[2] - 24), next, 0.4, 0.2, 'triangle', music);
      if (k % 2 === 0 || B) tone(hz(c[[0, 1, 2, 3, 2, 1][k]]), next, 0.7, 0.07, 'triangle', music);
      const m = mel[step % mel.length]; if (m !== null && (B || Math.floor(step / 48) % 3 !== 2)) { tone(hz(m + 12 + (B ? -3 : 0)), next, 1.3, 0.085, 'sine', music); tone(hz(m + 24 + (B ? -3 : 0)), next, 0.4, 0.024, 'sine', music); }
      step++; next += d;
    }
  }, 90);
}
