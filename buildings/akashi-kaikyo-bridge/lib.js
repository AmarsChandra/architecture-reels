// Akashi Kaikyo Bridge helpers: constants, terrain, water, follow shots, props.
// 1 unit = 5 m. The bridge runs along X: Kobe / Honshu at -X, Awaji Island at +X.
// The strait (shipping lanes) runs along Z.
import * as THREE from 'three';

export const XT = 199;            // towers at x = ±XT (1,990 m main span)
export const XA = 391;            // anchorages at x = ±XA (960 m side spans)
export const KOBE_SHORE = -372;
export const AWAJI_SHORE = 372;
export const TH = 56.6;           // tower top (283 m)
export const DY = 16;             // road surface
export const DB = 13.2;           // truss underside
export const DW = 7;              // deck width (z = ±3.5)
export const LZ = 3.9;            // tower leg centre z
export const CZ = 3.7;            // main cable z
export const CABLE_LOW = 18.2;    // cable at mid-span (sag ≈ 1/10)

export function cableY(x, xt = XT) {
  const ax = Math.abs(x);
  if (ax <= xt) return CABLE_LOW + (TH + 0.6 - CABLE_LOW) * (ax / xt) ** 2;
  const u = Math.min(1, (ax - xt) / (XA - xt));
  return (TH + 0.6) + (DY + 3 - (TH + 0.6)) * u - 10 * 4 * u * (1 - u) * 0.6;
}

const sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export function height(x, z) {
  let h;
  if (x < 0) {
    const d = (KOBE_SHORE + 8 * Math.sin(z / 50)) - x;               // >0 on land (Kobe / Tarumi)
    h = -14 + 16.5 * sm(-40, 4, d);
    h += 70 * sm(230, 460, d) * (0.8 + 0.2 * Math.sin(z / 60));      // Rokko mountains behind the city
    h += 10 * sm(260, 480, d) * Math.sin(x / 37 + z / 29);
  } else {
    const d = x - (AWAJI_SHORE + 8 * Math.sin(z / 43 + 1));          // Awaji Island: green hills
    h = -14 + 16.5 * sm(-40, 3, d);
    h += 42 * sm(20, 190, d) * (0.75 + 0.25 * Math.sin(z / 70 + 1.2)) + 6 * Math.sin(z / 31) * sm(20, 120, d);
  }
  return h;
}
export function terrain(parent) {
  const geo = new THREE.PlaneGeometry(2800, 2400, 200, 170); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z)); }
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const GREEN = [0x8fbf64, 0x7aad55, 0x9cc274, 0x6e9e4c].map(h => new THREE.Color(h));
  const ROCK = [0xb59f86, 0xa58e74].map(h => new THREE.Color(h));
  const SAND = new THREE.Color(0xe8d9b0), BED = new THREE.Color(0x5d8fa6), PAVE = new THREE.Color(0xd8d2c6);
  for (let f = 0; f < pos.count; f += 3) {
    const ny = n.getY(f), y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 14), Math.floor((z + 3000) / 14));
    if (y < -1.5) c.copy(BED);
    else if (y < 1.4) c.copy(SAND);
    else if (ny < 0.72) c.copy(ROCK[Math.floor(hh * 2)]);
    else if (x < 0 && y < 6) c.copy(PAVE);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

let _rip = null;
export function rippleTexture() {
  if (_rip) return _rip;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#eef3f6'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 150; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(150,175,190,0.55)'; g.lineWidth = 2 + r() * 3; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 4;
  _rip = t; return t;
}

// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.9, flow = 0) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * (2.8 + flow) + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.shake = () => [0, 0, 0];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    const sh = dir.shake(t); if (sh[0] || sh[1] || sh[2]) dir.cam.position.add(new THREE.Vector3(...sh));
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(m.scale.x, Math.max(len, 1e-3), m.scale.z);
}

export function roadTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5b6066'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#3c4046'; g.fillRect(0, 112, 256, 32);            // central open grating
  g.strokeStyle = '#7d848b'; g.lineWidth = 2; for (let x = 0; x < 256; x += 8) { g.beginPath(); g.moveTo(x, 112); g.lineTo(x, 144); g.stroke(); }
  g.fillStyle = '#f4f4f0';
  for (const y of [40, 76, 180, 216]) for (let x = 0; x < 256; x += 64) g.fillRect(x, y, 34, 4);
  g.fillRect(0, 6, 256, 4); g.fillRect(0, 246, 256, 4); g.fillRect(0, 104, 256, 3); g.fillRect(0, 149, 256, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// small low-poly car along +X (≈1.05 u ≈ 5 m)
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.05, 0.3, 0.5], color, [0, 0.07, 0]);
  kit.box(g, [0.55, 0.24, 0.45], 0x2d3a46, [-0.07, 0.36, 0]);
  parent.add(g); return g;
}
// container ship along +X, length ≈ L
export function containerShip(kit, parent, hull = 0x2f4f6f, L = 34) {
  const g = new THREE.Group(), W = L * 0.16;
  kit.box(g, [L, 3, W], hull, [0, -2.2, 0]);
  kit.box(g, [L + 0.1, 0.5, W + 0.1], 0xb0413e, [0, -2.4, 0]);
  const bow = kit.box(g, [W * 0.75, 3, W * 0.75], hull, [L / 2, -2.2, 0]); bow.rotation.y = Math.PI / 4;
  const cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xf4f1ea, 0x9b7fd1];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) kit.box(g, [L * 0.09, 1.4 + ((i + j) % 3) * 0.7, W * 0.44], cols[(i * 2 + j) % 6], [-L * 0.25 + i * L * 0.1, 0.8, (j - 0.5) * W * 0.48]);
  kit.box(g, [L * 0.12, 4.5, W * 0.9], 0xf4f1ea, [-L * 0.42, 0.8, 0]);
  kit.box(g, [L * 0.13, 0.6, W * 0.95], 0x3a4f63, [-L * 0.42, 4.3, 0]);
  kit.box(g, [1, 2, 1], 0x2b2b2b, [-L * 0.45, 5.3, 0]);
  parent.add(g); return g;
}
export function ferry(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [16, 1.8, 4.6], 0xf4f1ea, [0, -1.0, 0]);
  kit.box(g, [16.2, 0.4, 4.8], 0x2f6bb0, [0, -0.8, 0]);
  kit.box(g, [11, 1.8, 4.0], 0xf4f1ea, [0, 0.8, 0]);
  kit.box(g, [11.1, 0.55, 4.1], 0x3a4f63, [0, 1.6, 0]);
  kit.box(g, [5, 1.5, 3.4], 0xf4f1ea, [0, 2.6, 0]);
  kit.box(g, [1.1, 2.6, 1.1], 0x2f6bb0, [-1, 3.8, 0]);
  parent.add(g); return g;
}
export function tug(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [6, 1.4, 2.4], 0xe8402f, [0, -0.8, 0]);
  kit.box(g, [2.4, 1.6, 1.8], 0xf4f1ea, [0.4, 0.4, 0]);
  kit.box(g, [0.5, 1.4, 0.5], 0x2b2b2b, [-0.5, 1.6, 0]);
  parent.add(g); return g;
}
export function helicopter(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [3.2, 1.6, 1.5], 0xf2b632, [0, -0.8, 0], { center: true });
  kit.box(g, [1.2, 0.9, 1.3], 0x2d3a46, [1.4, 0.1, 0], { center: true });
  kit.rod(g, [-1.4, 0.2, 0], [-5.2, 0.6, 0], 0.22, 0xf2b632);
  kit.box(g, [0.3, 1.2, 0.12], 0xe8402f, [-5.2, 0.4, 0]);
  for (const s of [-1, 1]) kit.box(g, [3, 0.12, 0.12], 0x2b2b2b, [0, -1.25, s * 0.7], { center: true });
  const rot = new THREE.Group(); rot.position.y = 0.2; g.add(rot);
  kit.box(rot, [8, 0.08, 0.35], 0x2b2b2b, [0, 0, 0], { center: true });
  kit.box(rot, [0.35, 0.08, 8], 0x2b2b2b, [0, 0, 0], { center: true });
  const tr = new THREE.Group(); tr.position.set(-5.2, 0.6, 0.15); g.add(tr);
  kit.box(tr, [1.6, 0.2, 0.05], 0x2b2b2b, [0, 0, 0], { center: true });
  g.userData.spin = t => { rot.rotation.y = t * 30; tr.rotation.z = t * 40; };
  parent.add(g); return g;
}
