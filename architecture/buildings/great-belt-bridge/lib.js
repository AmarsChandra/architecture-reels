// Great Belt Bridge helpers. Geometry constants + water/merge/rod helpers adapted from humber-bridge/lib.js,
// withFollow/placeHud/avoidBand adapted from garabit-viaduct/lib.js. 1 unit = 4 m.
// East Bridge along X: Sprogø (west) at -X, Zealand (east) at +X. The shipping channel runs along Z.
import * as THREE from 'three';

export const XT = 203;            // towers at x = ±XT (1,624 m main span)
export const XA = 337;            // anchor blocks at x = ±XA (535 m side spans)
export const TH = 63.5;           // tower top (254 m)
export const DY = 17.5;           // road surface (deck underside ~65 m above the sea)
export const DD = 1.1;            // deck box depth
export const DW = 7.0;            // deck width
export const LZ = 4.6;            // tower legs / cable planes at z = ±LZ
export const TT = TH + 0.8;       // cable over saddle
export const CL = DY + 1.6;       // cable low point at mid-span
export const AY = 15;             // cable enters the anchor block
export const NSEG = 112;          // deck box sections between the anchors
export const SEGL = (2 * XA) / NSEG;
export const PIER_STEP = 48;      // approach-span pier spacing (193 m)

export function cableY(x) {
  const ax = Math.abs(x);
  if (ax <= XT) return CL + (TT - CL) * (ax / XT) ** 2;
  const u = Math.min(1, Math.max(0, (ax - XT) / (XA - XT)));
  return TT + (AY - TT) * u - 6 * u * (1 - u);
}
// approach road height beyond the anchors (gently descending)
export function roadY(x) {
  const ax = Math.abs(x);
  if (ax <= XA) return DY;
  return DY - Math.min(1, (ax - XA) / 700) * 6;
}

let _rip = null;
export function rippleTexture() {
  if (_rip) return _rip;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e6eef2'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 170; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,1)' : 'rgba(60,90,110,0.8)'; g.lineWidth = 3 + r() * 4; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(300, 300); t.anisotropy = 4;
  _rip = t; return t;
}
export function sea(parent, color, size = 14000) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, map: rippleTexture() }));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.6; m.receiveShadow = true; parent.add(m); return m;
}
// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.9) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * 2.8 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: fn(t, u) -> {pos, look}; post hooks run after the camera is placed
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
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
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// HUD: keep an overlay sprite at a fixed screen spot (sx, sy), height = frac of frame
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(m.scale.x, Math.max(len, 1e-3), m.scale.z);
}

// merge many [geometry, matrix] pairs into one non-indexed geometry
export function mergeGeos(list) {
  const pos = [], nor = [];
  const nm = new THREE.Matrix3();
  for (const [geo0, mtx] of list) {
    const geo = geo0.index ? geo0.toNonIndexed() : geo0;
    const p = geo.attributes.position, n = geo.attributes.normal; nm.getNormalMatrix(mtx);
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mtx); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
const _cyl = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
export function rodMatrix(A, B, r) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(_up, d.normalize());
  return new THREE.Matrix4().compose(a, q, new THREE.Vector3(r, len, r));
}
export function mergedRods(rods, r, material) {
  const m = new THREE.Mesh(mergeGeos(rods.map(([A, B]) => [_cyl, rodMatrix(A, B, r)])), material);
  m.castShadow = true; return m;
}
const _box = new THREE.BoxGeometry(1, 1, 1);
export function boxMatrix([w, h, d], [x, y, z], ry = 0) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(w, h, d));
}
export function mergedBoxes(list, material) {
  const m = new THREE.Mesh(mergeGeos(list.map(([s, p, ry]) => [_box, boxMatrix(s, p, ry)])), material);
  m.castShadow = true; m.receiveShadow = true; return m;
}

// a tube following points
export function curveTube(pts, radius, material, segs = 200) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 8, false), material);
  m.castShadow = true; return m;
}

// streamlined closed steel box deck profile, extruded along +X, length L, centred
export function deckGeo(L, w = DW, d = DD) {
  const s = new THREE.Shape(), hw = w / 2;
  s.moveTo(-hw, d * 0.5); s.lineTo(hw, d * 0.5); s.lineTo(hw + 0.8, d * 0.15); s.lineTo(hw - 1.2, -d * 0.5);
  s.lineTo(-hw + 1.2, -d * 0.5); s.lineTo(-hw - 0.8, d * 0.15); s.lineTo(-hw, d * 0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(-L / 2, 0, 0); return g;
}

// small low-poly car (~1.2 u) along +X
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.15, 0.34, 0.52], color, [0, 0.08, 0]);
  kit.box(g, [0.6, 0.26, 0.48], 0x2d3a46, [-0.08, 0.42, 0]);
  parent.add(g); return g;
}
// container ship along +Z (bow at +Z), ~30 u long; containers merged per colour
const CC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xe9e2d4, 0xd9773a];
export function ship(kit, parent, hull = 0x2c3e50, seed = 1, L = 30, hs = null) {
  const g = new THREE.Group();
  const h = hs ?? L / 30;
  kit.box(g, [6 * h, 3.0 * h, L], hull, [0, -2.2 * h, 0]);
  kit.box(g, [6.1 * h, 0.5 * h, L + 0.1], 0xb8342a, [0, -2.4 * h, 0]);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3 * h, 5 * h, 3, 1), kit.mat(hull)); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI; bow.scale.set(1, 1, 0.6); bow.position.set(0, -0.8 * h, L / 2 + 2.4 * h); bow.castShadow = true; g.add(bow);
  kit.box(g, [5.4 * h, 4.2 * h, 4.2 * h], 0xf4f1ea, [0, 0.8 * h, -L / 2 + 3.2 * h]);
  for (let k = 0; k < 3; k++) kit.box(g, [5.5 * h, 0.35 * h, 4.3 * h], 0x3a4f63, [0, (1.8 + k * 1.2) * h, -L / 2 + 3.2 * h]);
  kit.box(g, [1.1 * h, 2.6 * h, 1.1 * h], 0x2b2b2b, [0, 5.0 * h, -L / 2 + 1.6 * h]);
  const byColor = CC.map(() => []); let k = seed;
  for (let z = -L / 2 + 6.6 * h; z <= L / 2 - 2.2 * h; z += 2.3 * h) for (let y = 0; y < 3; y++) for (const x of [-1.9, -0.63, 0.63, 1.9]) {
    k = (k * 5 + 3) % 11; const ci = (k + y + Math.abs(Math.round(z * 3))) % CC.length; if (y === 2 && (k % 4 === 0)) continue;
    byColor[ci].push([[1.2 * h, 1.15 * h, 2.15 * h], [x * h, (0.2 + y * 1.2) * h, z], 0]);
  }
  byColor.forEach((list, i) => { if (list.length) g.add(mergedBoxes(list, kit.mat(CC[i]))); });
  parent.add(g); return g;
}
// low-poly gull
export function gull(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.3, 0.38, 0.42], 0xffffff, [0, 0, 0], { center: true });
  kit.box(g, [0.35, 0.12, 0.2], 0xf2b632, [0.75, 0, 0], { center: true });
  const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.2; g.add(pv); kit.box(pv, [0.55, 0.06, 1.5], 0xe9edf0, [0, 0, s * 0.75], { center: true }); pv.userData.s = s; return pv; });
  return { g, wings };
}
// irregular flat island slab with sloped sides (frustum), flat-shaded
export function islandGeo(rx, rz, h, slope, sides, rnd) {
  const top = [], bot = [];
  for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2, f = 0.85 + rnd() * 0.25; top.push([Math.cos(a) * rx * f, Math.sin(a) * rz * f]); bot.push([Math.cos(a) * (rx * f + slope), Math.sin(a) * (rz * f + slope)]); }
  const pos = [];
  for (let k = 0; k < sides; k++) {
    const k2 = (k + 1) % sides, A = top[k], B = top[k2], C = bot[k], D = bot[k2];
    pos.push(0, h, 0, B[0], h, B[1], A[0], h, A[1]);
    pos.push(A[0], h, A[1], B[0], h, B[1], D[0], -4, D[1], A[0], h, A[1], D[0], -4, D[1], C[0], -4, C[1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.userData.top = top; return g;
}
