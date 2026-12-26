// Kurobe Dam helpers. withFollow and bandGuard are copied from gotthard-base-tunnel/lib.js; speckleTex adapted from it;
// instBoxes / arrow / block taper adapted from hoover-dam/lib.js. New here: terrain functions, flat-shaded heightfield,
// rect/poly meshes with world UVs, simple props (truck, drill rig, loco, wagon).
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;

// ---------------- MAIN GORGE: 1 unit = 2 m. River along +x (downstream). Dam upstream face crown at x = 0. ----------------
export const H = 93;                     // dam height (186 m)
export const RW = 2;                     // river surface
export const LAKE = 88;                  // full reservoir level
export const R = 150;                    // arch plan radius
export const hw = y => 12 + 1.1 * y;     // gorge half-width at height y (near the dam)
export const thick = y => 4 + 16 * Math.pow(Math.max(0, 1 - y / H), 1.15);   // 40 m base -> 8 m crest (÷2)
export const off = (z, k) => k * z * z / (2 * R);
export const theta = (z, k) => Math.atan(k * z / R);
export const zc = x => { const a = Math.abs(x); if (a < 70) return 0; return 40 * Math.sin((x - Math.sign(x) * 70) / 140) * sm((a - 70) / 120); };
const smin = (a, b, k = 10) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
export function Hm(x, z) {
  const d = Math.abs(z - zc(x));
  let g = d < 12 ? 0 : (d - 12) / 1.1;
  const nk = sm((Math.abs(x) - 60) / 70) * sm(g / 15);
  g += nk * (7 * Math.sin(x / 13.7 + z / 9.1) * Math.sin(z / 11.3 - x / 17.9) + 3.5 * Math.sin(x / 5.3 - z / 7.7));
  const M = 128 + 70 * (0.5 + 0.5 * Math.sin(x / 97 + 1.3) * Math.sin(z / 83 + 0.4)) + 60 * Math.max(0, Math.sin(x / 61 + z / 47) * Math.sin(z / 53 - x / 71))
    + 5 * Math.sin(x / 9 + z / 7) + 0.16 * Math.max(0, d - 150);
  return smin(g, M);
}

// ---------------- DIORAMA (cutaway mountain): face is the plane z = DZ, mountain at z < DZ; camera always z > DZ ----------------
export const DZ = 2000;
export const XA = -272, XB = 272;        // tunnel portals
const KP = [[-900, 0], [-276, 0], [-273, 15], [-250, 34], [-215, 80], [-175, 128], [-140, 150], [-100, 128], [-62, 176], [-25, 160], [12, 205], [58, 186],
  [100, 214], [140, 188], [178, 150], [214, 112], [245, 66], [266, 30], [271, 18], [274.5, 0], [900, 0]];
export const prof = x => {
  for (let i = 0; i < KP.length - 1; i++) if (x <= KP[i + 1][0]) { const [a, ya] = KP[i], [b, yb] = KP[i + 1]; return lerp(ya, yb, (b - a) < 6 ? (x - a) / (b - a) : sm((x - a) / (b - a))); }
  return 0;
};
export function Hd(x, z) {
  const dz = Math.max(0, DZ - z), p0 = prof(x);
  const w = sm(dz / 60);
  let m = p0;
  if (w > 0) {
    const pv = prof(x + 18 * Math.sin(dz / 47)) * (0.86 + 0.14 * Math.sin(dz / 33 + x / 51)) + 8 * Math.sin(x / 9.3 + dz / 12.1) * Math.sin(dz / 17 + x / 23) * clamp(p0 / 30);
    m = lerp(p0, pv, w);
  }
  const bg = sm((dz - 120) / 260);
  if (bg > 0) m = Math.max(m, 300 * bg * (0.62 + 0.38 * Math.sin(x / 71 + dz / 83) * Math.sin(x / 37 - dz / 61)));
  return m;
}

// ---------------- flat-shaded vertex-coloured heightfield on a non-uniform grid ----------------
export function heightfield(parent, xs, zs, h, colorFn) {
  const n = (xs.length - 1) * (zs.length - 1) * 6, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const Hh = zs.map(z => xs.map(x => h(x, z)));
  let k = 0; const c = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  const tri = (p, q, r) => {
    A.set(...p); B.set(...q); C.set(...r);
    N.subVectors(C, B).cross(new THREE.Vector3().subVectors(A, B)).normalize(); if (N.y < 0) N.negate();
    colorFn(c, (A.y + B.y + C.y) / 3, N.y, (A.x + B.x + C.x) / 3, (A.z + B.z + C.z) / 3);
    for (const v of [p, q, r]) { pos.set(v, k * 3); col.set([c.r, c.g, c.b], k * 3); k++; }
  };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const p00 = [xs[i], Hh[j][i], zs[j]], p10 = [xs[i + 1], Hh[j][i + 1], zs[j]], p01 = [xs[i], Hh[j + 1][i], zs[j + 1]], p11 = [xs[i + 1], Hh[j + 1][i + 1], zs[j + 1]];
    if ((i + j) % 2) { tri(p00, p01, p10); tri(p10, p01, p11); } else { tri(p00, p01, p11); tri(p00, p11, p10); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// grid coordinates: fine spacing inside [-a, a], coarse outside, up to +-b
export function grid(a, fine, b, coarse) {
  const out = [];
  for (let x = -b; x < -a; x += coarse) out.push(x);
  for (let x = -a; x <= a + 1e-6; x += fine) out.push(x);
  for (let x = a + coarse; x <= b + 1e-6; x += coarse) out.push(x);
  return out;
}

// ---------- follow shots + hooks that run after the camera is placed (copied from gotthard-base-tunnel) ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir), after = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld(); dir.cam.updateProjectionMatrix();
    after.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  dir.after = f => after.push(f);
  return dir;
}

// ---------- keep overlay sprites out of the caption band (NDC y in [-band, band]) (copied from gotthard-base-tunnel) ----------
export function bandGuard(camera, sprites, band = 0.2) {
  const f = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3(), wp = new THREE.Vector3();
  return () => {
    camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    for (const s of sprites) {
      const U = s.userData;
      if (U._bgShift && s.position.equals(U._bgShift)) s.position.copy(U._bgBase);
      if (!s.visible) continue;
      U._bgBase = s.position.clone();
      s.updateMatrixWorld(); wp.setFromMatrixPosition(s.matrixWorld);
      v.copy(wp).sub(camera.position); const d = v.dot(f); if (d <= 0.5) continue;
      const half = d * tanH;
      const ws = new THREE.Vector3().setFromMatrixScale(s.matrixWorld);
      const y = v.dot(up) / half, cy = s.center.y, h = ws.y / half;
      const lo = y - cy * h, hi = y + (1 - cy) * h;
      if (hi < -band || lo > band) continue;
      const mid = (lo + hi) / 2;
      const dy = mid >= 0 ? (band + 0.02 - lo) : (-band - 0.02 - hi);
      const offv = up.clone().multiplyScalar(dy * half);
      if (s.parent && !s.parent.isScene) {
        const pinv = new THREE.Matrix4().copy(s.parent.matrixWorld).invert();
        s.position.copy(wp.clone().add(offv).applyMatrix4(pinv));
      } else s.position.add(offv);
      U._bgShift = s.position.clone();
    }
  };
}

// ---------- procedural speckle texture (world-UV, repeat every `period` units) ----------
export function speckleTex({ base, specks = [], bands = [], seed = 1, size = 512, period = 24 }) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (const b of bands) for (let k = 0; k < b.n; k++) {
    const y = r() * size, h = b.h * (0.5 + r());
    g.fillStyle = b.color; g.globalAlpha = b.alpha ?? 0.5; g.fillRect(0, y, size, h); if (y + h > size) g.fillRect(0, y - size, size, h);
  }
  g.globalAlpha = 1;
  for (const sp of specks) for (let k = 0; k < sp.n; k++) {
    const x = r() * size, y = r() * size, rx = sp.r0 + r() * (sp.r1 - sp.r0), ry = rx * (sp.flat ?? (0.5 + r() * 0.6));
    g.fillStyle = sp.color; g.globalAlpha = sp.alpha ?? 1;
    for (const [dx, dy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, r() * 0.6 - 0.3, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / period, 1 / period); t.anisotropy = 4;
  return t;
}

// ---------- instanced boxes with per-instance colour (from hoover-dam) ----------
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    m.setColorAt(i, col.set(o.c ?? 0xffffff));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// arrow from A to B (rod + cone), .userData.setK(k) grows it (from hoover-dam)
export function arrow(parent, A, B, radius, material) {
  const g = new THREE.Group(); parent.add(g);
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), len = a.distanceTo(b), head = Math.min(len * 0.4, radius * 4.5);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 8).translate(0, 0.5, 0), material);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.4, head, 10).translate(0, -head / 2, 0), material);
  g.add(shaft, cone);
  g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.userData.setK = k => { const L = Math.max(1e-3, len * k); shaft.scale.y = Math.max(1e-3, L - head * k); cone.position.y = L; cone.scale.setScalar(Math.max(1e-3, k)); g.visible = k > 0.01; };
  g.userData.setK(1);
  return g;
}

// dam block: box tapered on the downstream side according to curvature k (from hoover-dam)
export function makeBlock(t, h, w, material) {
  const geo = new THREE.BoxGeometry(t, h, w);
  const base = Float32Array.from(geo.attributes.position.array);
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.taper = k => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x0 = base[i * 3], z0 = base[i * 3 + 2]; p.setZ(i, z0 * Math.max(0.25, 1 - k * (x0 + t / 2) / R) * 1.02); }
    p.needsUpdate = true; geo.computeBoundingSphere();
  };
  return mesh;
}

// rectangle in the plane z = zf whose corners can be moved each frame; UVs = world xy (for the face texture)
export function rectMesh(parent, material, zf) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  m.userData.set = (x0, x1, y0, y1) => {
    const p = g.attributes.position, uv = g.attributes.uv;
    [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y], i) => { p.setXYZ(i, x, y, zf); uv.setXY(i, x, y); });
    p.needsUpdate = true; uv.needsUpdate = true; m.visible = x1 - x0 > 0.01 && y1 - y0 > 0.01;
  };
  return m;
}
// polygon (list of [x,y]) in the plane z = zf with world-xy UVs
export function polyMesh(parent, material, pts, zf) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, zf);
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; parent.add(m); return m;
}

// ---------------- props ----------------
export function colorGroup(parent, list) {   // list of {s, p, c, ry?}
  const g = new THREE.Group(); parent.add(g);
  for (const b of list) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...b.s), matC(b.c)); m.position.set(...b.p); if (b.ry) m.rotation.y = b.ry; if (b.rz) m.rotation.z = b.rz;
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  return g;
}
const _mc = new Map();
export const matC = c => { if (!_mc.has(c)) _mc.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })); return _mc.get(c); };
const wheel = (g, x, y, z, r) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.35, 10), matC(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, y, z); g.add(w); };
// truck along +x, ~7 long, wheels on y = 0
export function truck(parent, color = 0xf2b632, load = 0x9aa0a6) {
  const g = colorGroup(parent, [
    { s: [6.6, 0.5, 2.3], p: [0, 0.8, 0], c: 0x3a3f47 },
    { s: [2.0, 2.0, 2.3], p: [2.4, 2.0, 0], c: color },
    { s: [0.1, 0.8, 2.0], p: [3.42, 2.4, 0], c: 0x2d3a46 },
    { s: [4.0, 1.3, 2.4], p: [-0.9, 1.7, 0], c: color },
    { s: [3.6, 0.6, 2.0], p: [-0.9, 2.5, 0], c: load },
  ]);
  for (const x of [2.3, -0.6, -2.2]) for (const z of [1.05, -1.05]) wheel(g, x, 0.55, z, 0.55);
  return g;
}
// 1950s drill rig (rail jumbo) along +x, booms pointing +x
export function drillRig(parent) {
  const g = colorGroup(parent, [
    { s: [6, 1.0, 3], p: [0, 0.9, 0], c: 0x3a3f47 },
    { s: [4.5, 2.2, 2.6], p: [-0.6, 2.5, 0], c: 0xf2b632 },
    { s: [1.6, 3.6, 3.2], p: [1.8, 3.2, 0], c: 0xe86a5c },
    { s: [0.5, 0.5, 3.6], p: [1.8, 5.2, 0], c: 0x3a3f47 },
  ]);
  for (const x of [2, -2]) for (const z of [1.3, -1.3]) wheel(g, x, 0.45, z, 0.45);
  const booms = [];
  for (const [y, z] of [[2.2, 1.1], [2.2, -1.1], [4.2, 0.9], [4.2, -0.9], [3.2, 0]]) {
    const piv = new THREE.Group(); piv.position.set(2.4, y, z); g.add(piv);
    const b = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 0.22), matC(0x8e959c)); b.position.x = 1.7; piv.add(b);
    const bit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), matC(0xdfe3e6)); bit.position.x = 3.9; piv.add(bit);
    booms.push({ piv, bit });
  }
  g.userData.booms = booms;
  return g;
}
// small gorge-railway loco + wagon along +x (wheels on y = 0); scale ~ 1 unit = 2 m
export function loco(parent) {
  const g = colorGroup(parent, [
    { s: [4.2, 0.4, 1.3], p: [0, 0.45, 0], c: 0x2a2d31 },
    { s: [2.6, 1.3, 1.2], p: [0.5, 1.3, 0], c: 0x3f7d6e },
    { s: [1.3, 1.9, 1.3], p: [-1.3, 1.6, 0], c: 0x3f7d6e },
    { s: [1.35, 0.5, 1.35], p: [-1.3, 2.7, 0], c: 0x2a2d31 },
    { s: [0.35, 0.8, 0.35], p: [1.5, 2.3, 0], c: 0x2a2d31 },
  ]);
  for (const x of [1.2, -1.2]) for (const z of [0.55, -0.55]) wheel(g, x, 0.3, z, 0.3);
  return g;
}
export function wagon(parent) {
  const g = colorGroup(parent, [
    { s: [3.8, 0.35, 1.3], p: [0, 0.45, 0], c: 0x2a2d31 },
    { s: [3.6, 0.7, 1.3], p: [0, 0.95, 0], c: 0x8a5a3c },
    { s: [1.0, 0.45, 0.6], p: [-1.1, 1.5, -0.3], c: 0xe8e2d4 }, { s: [1.0, 0.45, 0.6], p: [0.1, 1.5, 0.3], c: 0xe8e2d4 }, { s: [1.0, 0.45, 0.6], p: [1.1, 1.5, -0.2], c: 0xdcd4c2 },
  ]);
  for (const x of [1.2, -1.2]) for (const z of [0.55, -0.55]) wheel(g, x, 0.3, z, 0.3);
  return g;
}
// big excavator (for the "giant machines" pile), along +x
export function excavator(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const body = colorGroup(g, [
    { s: [7, 1.4, 5], p: [0, 0.7, 0], c: 0x3a3f47 },
    { s: [6, 3, 4.4], p: [-0.5, 2.9, 0], c: 0xf2b632 },
    { s: [2, 2.2, 2], p: [1.8, 5.4, 1.1], c: 0xf2b632 },
    { s: [1.9, 1.2, 1.9], p: [1.8, 5.7, 1.1], c: 0x2d3a46 },
  ]);
  const arm = new THREE.Group(); arm.position.set(2.5, 4, -0.8); g.add(arm);
  colorGroup(arm, [{ s: [8, 1.0, 1.0], p: [4, 0, 0], c: 0xf2b632, rz: 0.5 }, { s: [1, 6, 1], p: [7.8, -0.4, 0], c: 0xf2b632 }, { s: [2.2, 1.6, 2], p: [8.2, -3.5, 0], c: 0x6b6f73 }]);
  g.scale.setScalar(s); g.userData.arm = arm;
  return g;
}
