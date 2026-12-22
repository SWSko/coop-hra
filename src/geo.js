import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// Úroveň detailu kriviek: pozadie nízka, postavičky vysoká.
import { fadeable } from './materials.js';
export const Q = { lod: 0.6 };
export const seg = (n, min = 8) => Math.max(min, Math.round(n * Q.lod));

// UV podľa skutočnej veľkosti, aby textúra nebola nikde natiahnutá. axis = smer vlákna dreva.
export function worldUV(g, s = 0.25, axis = 'x') {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  const off = Math.random();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let along, across;
    if (axis === 'x') { along = x; across = ay > az ? z : y; if (ax > ay && ax > az) { along = z; across = y; } }
    else if (axis === 'z') { along = z; across = ay > ax ? x : y; if (az > ax && az > ay) { along = x; across = y; } }
    else { along = y; across = ax > az ? z : x; if (ay > ax && ay > az) { along = x; across = z; } }
    uv[i * 2] = along * s + off; uv[i * 2 + 1] = across * s + off;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export const rbox = (w, h, d, r = 0.12, s = 0.25, axis) => {
  const g = new RoundedBoxGeometry(w, h, d, Q.lod > 0.5 ? 2 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  return worldUV(g, s, axis || (w >= d && w >= h ? 'x' : d >= h ? 'z' : 'y'));
};
export const lathe = (pts, sg = 40, uv) => {
  // profil musí ísť zdola nahor, inak by boli plochy obrátené dovnútra
  let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar < 0) pts = [...pts].reverse();
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg(sg, 12));
  if (uv) scaleUV(g, uv[0], uv[1]);
  return g;
};
export function scaleUV(g, a, b) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; }
// Hladká krivka cez body pre lathe
export const curve = (pts, n = 28) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(seg(n, pts.length + 3)).map((p) => [Math.max(0, p.x), p.y]);
export const tube = (pts, r, sg = 32, rs = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg(sg, 6), r, seg(rs, 5), closed);
export const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; return o; };
export const extr = (shape, depth, bevel = 0.06, sg = 3) => worldUV(toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: sg, curveSegments: seg(24, 5) }), 0.7));

// Zlúči nehybné objekty podľa druhu materiálu a úseku levelu. Farba ide do vrcholov, takže rôznofarebné veci zdieľajú jeden materiál.
const fams = new Map();
function family(m) {
  const f = m.userData.fam; if (!f) return [m.uuid, m, null];
  if (!fams.has(f)) { const c = m.clone(); c.color.set(0xffffff); c.vertexColors = true; fadeable(c); fams.set(f, c); }
  return [f, fams.get(f), m.color];
}
export function bakeStatic(root, chunk = 34) {
  root.updateMatrixWorld(true);
  const buckets = new Map(), out = new THREE.Group(), gone = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    g.clearGroups(); g.computeBoundingSphere();
    const [f, m, col] = family(o.material);
    if (col) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    const key = f + '|' + (o.castShadow ? Math.floor(g.boundingSphere.center.z / chunk) : 'far');
    if (!buckets.has(key)) buckets.set(key, { m, s: o.castShadow, list: [] });
    buckets.get(key).list.push(g); gone.push(o);
  });
  for (const { m, s, list } of buckets.values()) {
    const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = s; o.receiveShadow = true; out.add(o);
    list.forEach((g) => g.dispose());
  }
  gone.forEach((o) => o.geometry.dispose());
  return out;
}
// Zlúči diely modelu v rámci kĺbov; uzly v `keep` ostanú samostatne pohyblivé.
export function compact(root, keep) {
  const ks = new Set(keep), inv = new THREE.Matrix4(); root.updateMatrixWorld(true);
  for (const k of [root, ...ks]) {
    if (k.isMesh) continue; const by = new Map(), rm = []; inv.copy(k.matrixWorld).invert();
    const walk = (o) => { for (const c of o.children) { if (ks.has(c)) continue; if (c.isMesh && !c.material.transparent) { const g = c.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.clearGroups(); if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(g); rm.push(c); } walk(c); } };
    walk(k); rm.forEach((o) => o.removeFromParent()); for (const [m, l] of by) k.add(mesh(mergeGeometries(l), m));
  }
  return root;
}
