// Všetky textúry sa počítajú pri štarte, hra nesťahuje žiadne obrázky.
import * as THREE from 'three';

const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const mod = (a, n) => ((a % n) + n) % n;
function vnoise(x, y, px, py, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = mod(ix, px), x1 = mod(ix + 1, px), y0 = mod(iy, py), y1 = mod(iy + 1, py);
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(u, v, fx, fy, oct, s) {
  let sum = 0, amp = 0.5, n = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(u * fx, v * fy, fx, fy, s + i); n += amp;
    amp *= 0.5; fx *= 2; fy *= 2;
  }
  return sum / n;
}
const mix = (a, b, t) => a + (b - a) * t;
const sat = (x) => Math.min(1, Math.max(0, x));

function bake(size, strength, fn) {
  const col = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4), rgh = new Uint8Array(size * size * 4);
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, y / size), i = y * size + x;
    H[i] = o[3];
    col[i * 4] = sat(o[0]) * 255; col[i * 4 + 1] = sat(o[1]) * 255; col[i * 4 + 2] = sat(o[2]) * 255; col[i * 4 + 3] = 255;
    rgh[i * 4 + 1] = sat(o[4]) * 255; rgh[i * 4 + 3] = 255;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const dx = (H[y * size + mod(x - 1, size)] - H[y * size + mod(x + 1, size)]) * strength;
    const dy = (H[mod(y - 1, size) * size + x] - H[mod(y + 1, size) * size + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1);
    nor[i * 4] = (dx * l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255;
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(nor), roughnessMap: tex(rgh) };
}

export const TEX = {};
export const bakers = {
  wood: () => bake(512, 5, (u, v) => {
    const warp = fbm(u, v, 2, 3, 3, 11) * 0.9;
    const ring = Math.sin((v * 7 + warp * 1.6) * Math.PI * 2) * 0.5 + 0.5;
    const fine = fbm(u, v, 4, 96, 2, 5), pore = fbm(u, v, 10, 160, 1, 77);
    const t = sat(ring * 0.4 + fine * 0.6);
    const p = pore > 0.72 ? (pore - 0.72) * 2.4 : 0;
    return [mix(0.74, 1, t) - p * 0.3, mix(0.62, 0.95, t) - p * 0.33, mix(0.5, 0.88, t) - p * 0.3, t * 0.35 + fine * 0.3 - p * 0.9, 0.95 - t * 0.25];
  }),
  cork: () => bake(256, 5, (u, v) => {
    const a = fbm(u, v, 14, 14, 3, 21), b = fbm(u, v, 40, 40, 2, 9), d = 1 - 0.32 * sat((0.4 - a) * 14);
    const t = 0.65 + b * 0.5;
    return [0.84 * t * d, 0.62 * t * d, 0.4 * t * d, b * 0.6 + (d - 1) * 0.9, 1];
  }),
  fabric: () => bake(256, 3.2, (u, v) => {
    const n = 32, x = u * n, y = v * n, over = (Math.floor(x) + Math.floor(y)) % 2;
    const a = Math.sin((x % 1) * Math.PI), b = Math.sin((y % 1) * Math.PI);
    const h = over ? a * 0.6 + a * b * 0.6 : b * 0.6 + a * b * 0.6, f = fbm(u, v, 24, 24, 3, 3);
    const t = 0.72 + h * 0.18 + f * 0.16;
    return [t, t, t, h + f * 0.35, 1];
  }),
  yarn: () => bake(256, 3, (u, v) => {
    const s = 10, y = v * s, h = Math.sin((y % 1) * Math.PI), tw = Math.sin((u * 26 + y * 1.0) * Math.PI * 2) * 0.5 + 0.5;
    const t = 0.55 + h * 0.4 + tw * 0.1 * h;
    return [t, t, t, h * 1.6 + tw * 0.35 * h, 1];
  }),
  metal: () => bake(256, 0.7, (u, v) => {
    const s = fbm(u, v, 3, 120, 2, 31), b = fbm(u, v, 5, 5, 3, 8), t = 0.88 + s * 0.12;
    return [t, t, t, s, 0.45 + b * 0.6];
  }),
  paint: () => bake(256, 0.9, (u, v) => {
    const a = fbm(u, v, 6, 6, 4, 14), t = 0.93 + a * 0.08;
    return [t, t, t, a, 0.7 + a * 0.5];
  }),
  pages: () => bake(128, 2.5, (u, v) => {
    const l = fbm(u, v, 2, 64, 1, 6), t = 0.82 + l * 0.2;
    return [t, t * 0.95, t * 0.84, l, 1];
  }),
};

export const MADE = []; // obrázky vytvorené pre level; pri jeho zrušení sa uvoľnia z grafickej pamäte (zdieľané sa samy nahrajú znova)
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  MADE.push(t); return t;
}
