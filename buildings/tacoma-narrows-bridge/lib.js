// Tacoma Narrows helpers: geometry constants, terrain, water, baking, HUD overlays, props.
// 1 unit = 1 m. Bridges run along X (Gig Harbor side at -X, Tacoma at +X); the strait runs along Z.
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export const SPAN = 853;              // 2,800 ft main span
export const XT = SPAN / 2;           // towers at x = ±XT
export const XA = XT + 335;           // anchorages (1,100 ft side spans)
export const SHORE = 560;             // shoreline |x|
export const DY = 60;                 // road surface (~195 ft clearance)
export const TY = 130;                // tower top (~425 ft above water)
export const CLOW = DY + 3;           // cable low point at mid-span
export const Z2 = -80;                // the 2007 twin

export function cableY(x) {
  const ax = Math.abs(x);
  if (ax <= XT) return CLOW + (TY + 0.5 - CLOW) * (ax / XT) ** 2;
  const u = Math.min(1, (ax - XT) / (XA - XT));
  return TY + 0.5 + (DY + 2 - (TY + 0.5)) * u - 14 * u * (1 - u);
}

const sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export function height(x, z) {
  const d = Math.abs(x) - SHORE, s = Math.sign(x);
  let h = -14 + 16 * sm(-40, 6, d);
  h += 56 * sm(8, 120, d) * (0.88 + 0.12 * Math.sin(z / 61 + s));
  h += 5 * sm(110, 260, d) * Math.sin(x / 37 + z / 29);
  if (d > 0 && (Math.abs(z) < 16 || Math.abs(z - Z2) < 16)) h = Math.min(h, DY - 0.4);   // road cuts
  return h;
}
export function terrain(parent) {
  const geo = new THREE.PlaneGeometry(2800, 3200, 200, 200); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const GREEN = [0x6e9e4c, 0x5f8f45, 0x7aad55, 0x4f7f3d].map(h => new THREE.Color(h));
  const ROCK = [0xa89a86, 0x968873].map(h => new THREE.Color(h));
  const SAND = new THREE.Color(0xcdbf9a), BED = new THREE.Color(0x4f7f96);
  for (let f = 0; f < pos.count; f += 3) {
    const ny = n.getY(f), y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 16), Math.floor((z + 3000) / 16));
    if (y < -1.5) c.copy(BED); else if (y < 2.2) c.copy(SAND); else if (ny < 0.62) c.copy(ROCK[Math.floor(hh * 2)]); else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// light wave-dash texture for the flat sea
export function rippleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#eef3f6'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 150; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(150,175,190,0.55)'; g.lineWidth = 2 + r() * 3; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(160, 160); t.anisotropy = 4;
  return t;
}

// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 220, segs = 60) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.9) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 16);
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * 3.1 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Merge every mesh under `group` into one mesh per material (static parts => few draw calls).
export function bake(group, { cast = true, recv = true } = {}) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map();
  group.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.clone(); g = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const [m, gs] of byMat) { const mesh = new THREE.Mesh(mergeGeometries(gs), m); mesh.castShadow = cast; mesh.receiveShadow = recv; out.add(mesh); }
  out.position.copy(group.position); out.rotation.copy(group.rotation); out.scale.copy(group.scale);
  if (group.parent) { group.parent.add(out); group.parent.remove(group); }
  return out;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}
// unit rod (length 1 along +Y) for setRod
export function unitRod(parent, r, material) {
  const geo = new THREE.CylinderGeometry(r, r, 1, 6); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = true; parent.add(m); return m;
}

export function ferry(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [30, 2.6, 10], 0xf4f1ea, [0, -1.4, 0]);
  kit.box(g, [30.2, 0.6, 10.2], 0x2f6b4f, [0, -1.2, 0]);
  kit.box(g, [12, 2.4, 8], 0xf4f1ea, [-4, 1.2, 0]);
  kit.box(g, [12.1, 0.7, 8.1], 0x3a4f63, [-4, 2.3, 0]);
  kit.box(g, [1.4, 4, 1.4], 0x2b2b2b, [-6, 3.6, 0]);
  kit.box(g, [1.5, 0.6, 1.5], 0xe8402f, [-6, 7.6, 0]);
  parent.add(g); return g;
}

// curved "twist" arrow in the YZ plane (radius r, arc `arc` rad), returns group
export function twistArrow(kit, parent, r, color, arc = 1.5) {
  const g = new THREE.Group(), m = kit.mat(color, { emissive: color, emissiveIntensity: 0.35 });
  const tor = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.06, 8, 32, arc), m); g.add(tor);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, r * 0.34, 12), m);
  cone.position.set(Math.cos(arc) * r, Math.sin(arc) * r, 0); cone.rotation.z = arc; g.add(cone);
  const holder = new THREE.Group(); holder.rotation.y = Math.PI / 2; holder.add(g); parent.add(holder);
  return holder;
}
