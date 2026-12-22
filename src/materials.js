import * as THREE from 'three';
import { TEX } from './textures.js';

const cache = new Map();
const FAM = { w: 1, v: 1, p: 1, m: 1, f: 1, y: 1, t: 1 };
const memo = (key, make) => { key += MQ.hq; if (!cache.has(key)) { const m = make(), r = m.roughness; if (!MQ.hq && !m.transparent && FAM[key[0]] && key[0] + key[1] !== 'gl') m.userData.fam = key[0] + r.toFixed(2); if (!MQ.hq && !m.transparent) fadeable(m); cache.set(key, m); } return cache.get(key); };
const n2 = (s) => new THREE.Vector2(s, s);

// Predmety medzi kamerou a hráčom sa bodkovane spriehľadnia, aby nezakryli postavičku.
export const FADE = { uFade: { value: new THREE.Vector4(0, 0, 1, 1) } }; // hĺbka, výška nôh, pomer strán, výška obrazu
export function fadeable(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uFade = FADE.uFade;
    s.fragmentShader = 'uniform vec4 uFade;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    if (vViewPosition.z < uFade.x) { float wy = (inverse(viewMatrix) * vec4(-vViewPosition, 1.)).y;
      if (wy > uFade.y) { vec2 q = gl_FragCoord.xy / uFade.w - vec2(uFade.z * .5, .45); float k = smoothstep(.5, .3, length(q)) * smoothstep(uFade.x, uFade.x - .8, vViewPosition.z); k = max(k, smoothstep(4.2, 3., vViewPosition.z));
        if (k * .92 > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard; } }`);
  }; m.customProgramCacheKey = () => 'fade'; return m;
}
// hq = lak a zamatový lesk (drahé), len pre postavičky a bossa
export const MQ = { hq: false };
const phys = (o) => { if (MQ.hq) return new THREE.MeshPhysicalMaterial(o); for (const k of ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenRoughness', 'sheenColor']) delete o[k]; return new THREE.MeshStandardMaterial(o); };

export const M = {
  wood: (c = 0xd9a066, rough = 0.62) => memo('w' + c + rough, () => new THREE.MeshStandardMaterial({ color: c, ...TEX.wood, roughness: rough, normalScale: n2(0.8) })),
  varnish: (c = 0xc98848) => memo('v' + c, () => phys({ color: c, ...TEX.wood, roughness: MQ.hq ? 0.55 : 0.46, normalScale: n2(0.45), clearcoat: 0.6, clearcoatRoughness: 0.22 })),
  paint: (c, coat = 0.8) => memo('p' + c + coat, () => phys({ color: c, ...TEX.paint, roughness: MQ.hq ? 0.5 : 0.62 - coat * 0.3, normalScale: n2(0.5), clearcoat: coat, clearcoatRoughness: 0.18 })),
  matte: (c) => memo('m' + c, () => new THREE.MeshStandardMaterial({ color: c, ...TEX.paint, roughness: 0.95, normalScale: n2(0.8) })),
  fabric: (c, sheen = 0xffffff) => memo('f' + c, () => phys({ color: c, ...TEX.fabric, roughness: 1, normalScale: n2(0.9), sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(c).lerp(new THREE.Color(sheen), 0.45) })),
  yarn: (c) => memo('y' + c, () => phys({ color: c, ...TEX.yarn, roughness: 1, normalScale: n2(1.1), sheen: 0.8, sheenRoughness: 0.45, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.4) })),
  metal: (c = 0xd8dbe0, rough = 0.38) => memo('t' + c + rough, () => new THREE.MeshStandardMaterial({ color: c, ...TEX.metal, roughness: rough, metalness: 1, normalScale: n2(0.5) })),
  cork: () => memo('cork', () => new THREE.MeshStandardMaterial({ ...TEX.cork, roughness: 1 })),
  pages: () => memo('pages', () => new THREE.MeshStandardMaterial({ ...TEX.pages, roughness: 1 })),
  glow: (c, i = 3) => memo('g' + c + i, () => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i })),
  glass: (c = 0xffffff, o = 0.25) => memo('gl' + c + o, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.06, transparent: true, opacity: o, depthWrite: false })),
  mapped: (key, map, extra = {}) => memo('x' + key, () => phys({ map, roughness: 0.6, ...extra })),
};
