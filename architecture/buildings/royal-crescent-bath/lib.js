// Royal Crescent helpers: crescent geometry (straight row <-> half ellipse), textures, animals, merging.
// 1 unit = 1 m. Crescent opens to the south (+Z, the lawn); houses sit to the north (-Z).
import * as THREE from 'three';

export const A = 57, B = 37;            // semi-axes of the half ellipse (arc length ~150 m)
export const GH = 4.5, CH = 9, TOPY = 16.3; // ground floor, giant order, parapet top
export const HAZ = 46;                   // ha-ha wall line (z)

// arc-length table for the half ellipse, s = 0 at the west end
const N = 2000, TH = [], SS = [];
{
  let s = 0, px = -A, pz = 0;
  for (let i = 0; i <= N; i++) {
    const th = Math.PI * (1 - i / N), x = A * Math.cos(th), z = -B * Math.sin(th);
    if (i) s += Math.hypot(x - px, z - pz);
    TH.push(th); SS.push(s); px = x; pz = z;
  }
}
export const LEN = SS[N];
function thetaAt(s) {
  s = Math.min(LEN, Math.max(0, s));
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (SS[m] < s) lo = m; else hi = m; }
  const f = (s - SS[lo]) / Math.max(1e-9, SS[hi] - SS[lo]);
  return TH[lo] + (TH[hi] - TH[lo]) * f;
}
// position + facing angle (local +Z faces the lawn) for arc position s and bend k (0 straight, 1 crescent)
export function frame(s, k) {
  const th = thetaAt(s);
  const ax = A * Math.cos(th), az = -B * Math.sin(th);
  let nx = -ax / (A * A), nz = -az / (B * B);       // inward normal
  const ang = Math.atan2(nx, nz);
  const sx = s - LEN / 2, sz = -B;
  return { x: sx + (ax - sx) * k, z: sz + (az - sz) * k, ang: ang * k };
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _sc = new THREE.Vector3(1, 1, 1), _Y = new THREE.Vector3(0, 1, 0);
// world matrix for an object at arc s, local offsets (along a, height y, toward-lawn off), bend k
export function placeMatrix(m, s, a, y, off, k, sx = 1, sy = 1, sz = 1, extraRot = 0) {
  const f = frame(s, k), c = Math.cos(f.ang), sn = Math.sin(f.ang);
  // local x (along) -> (cos, 0, -sin); local z (off) -> (sin, 0, cos)
  _p.set(f.x + a * c + off * sn, y, f.z - a * sn + off * c);
  _q.setFromAxisAngle(_Y, f.ang + extraRot); _sc.set(sx, sy, sz);
  return m.compose(_p, _q, _sc);
}
export function placeObj(o, s, a, y, off, k) {
  const f = frame(s, k), c = Math.cos(f.ang), sn = Math.sin(f.ang);
  o.position.set(f.x + a * c + off * sn, y, f.z - a * sn + off * c); o.rotation.y = f.ang;
}

// canvas textures
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
export function ashlarTex(rustic = false) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = rustic ? 'rgba(90,70,40,0.55)' : 'rgba(110,90,60,0.28)'; g.lineWidth = rustic ? 6 : 3;
    const rows = rustic ? 4 : 6;
    for (let r = 0; r <= rows; r++) { const y = r * h / rows; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const off = r % 2 ? w / 4 : 0; for (let x = off; x < w + 1; x += w / 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h / rows); g.stroke(); } }
  });
}
export function grassTex() {
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 900; n++) { const v = 200 + Math.floor(r() * 55); g.fillStyle = `rgba(${v - 60},${v},${v - 80},0.55)`; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5); }
    for (let n = 0; n < 500; n++) { g.fillStyle = 'rgba(60,100,40,0.35)'; g.fillRect(r() * w, r() * h, 2, 4 + r() * 4); }
  }, 120, 120);
}
export function cobbleTex() {
  let seed = 3; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8a8580'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < w; x += 16) { const v = 120 + Math.floor(r() * 50); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x + 1.5, y + 1.5, 13, 13); }
  });
}

// merge [geometry, matrix] pairs into one non-indexed geometry (optional per-part colours)
export function mergeGeos(list) {
  const pos = [], nor = [], col = []; const nm = new THREE.Matrix3(), v = new THREE.Vector3(), cc = new THREE.Color();
  let hasCol = false;
  for (const [geo0, mtx, color] of list) {
    const geo = geo0.index ? geo0.toNonIndexed() : geo0; const p = geo.attributes.position, n = geo.attributes.normal; nm.getNormalMatrix(mtx);
    if (color != null) { hasCol = true; cc.set(color); }
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mtx); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      if (color != null) col.push(cc.r, cc.g, cc.b); else col.push(1, 1, 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (hasCol) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const _box = new THREE.BoxGeometry(1, 1, 1);
export function boxM([w, h, d], [x, y, z], ry = 0) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(_Y, ry), new THREE.Vector3(w, h, d));
}
export function mergedBoxes(list, material) {   // list of [size, pos, ry, color]
  const m = new THREE.Mesh(mergeGeos(list.map(([s, p, ry, c]) => [_box, boxM(s, p, ry || 0), c])), material);
  m.castShadow = true; m.receiveShadow = true; return m;
}

// Bath townhouse filler: terrace rows of honey stone with grey roofs, merged into one mesh
export function terraces(parent, rects, seed = 1) {
  let sd = seed; const r = () => ((sd = (sd * 16807 + 11) % 2147483647) / 2147483647);
  const list = [], stones = [0xe2c896, 0xdcc08a, 0xe8d3a6, 0xd6b984], roof = 0x6f747c, win = 0x4a5560;
  for (const [x0, z0, x1, z1, ry] of rects) {
    for (let z = z0; z < z1; z += 22) {
      let x = x0;
      while (x < x1) {
        const w = 5 + r() * 3, h = 9 + r() * 7, d = 10;
        if (r() < 0.88) {
          const c = stones[Math.floor(r() * 4)], px = x + w / 2, pz = z + d / 2;
          const P = (a, b) => { const c2 = Math.cos(ry || 0), s2 = Math.sin(ry || 0); return [a * c2 + b * s2, -a * s2 + b * c2]; };
          const [qx, qz] = P(px, pz);
          list.push([[w, h, d], [qx, h / 2, qz], ry, c]);
          list.push([[w * 1.02, 1.4, d * 0.8], [qx, h + 0.7, qz], ry, roof]);
          for (let f = 0; f < 3; f++) if (h > 3.2 * f + 3) { const [wx, wz] = P(px, pz + d / 2 + 0.05); list.push([[w * 0.7, 1.2, 0.1], [wx, 2.4 + f * 3.2, wz], ry, win]); }
        }
        x += w + (r() < 0.1 ? 6 : 0);
      }
    }
  }
  const m = mergedBoxes(list, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); parent.add(m); return m;
}

// animals (local +X is forward)
export function sheep(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [1.3, 0.8, 0.85], 0xf4f1ea, [0, 0.36, 0]);
  kit.box(g, [0.42, 0.42, 0.4], 0x2b2b2b, [0.78, 0.75, 0]);
  for (const [x, z] of [[0.4, 0.25], [0.4, -0.25], [-0.4, 0.25], [-0.4, -0.25]]) kit.box(g, [0.14, 0.4, 0.14], 0x2b2b2b, [x, 0, z]);
  parent.add(g); return g;
}
export function cow(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [2.2, 1.1, 0.95], 0x8a5a3a, [0, 0.55, 0]);
  kit.box(g, [0.9, 0.7, 0.98], 0xf6f2ea, [-0.4, 0.75, 0]);
  kit.box(g, [0.6, 0.55, 0.55], 0x3a2e28, [1.3, 1.0, 0]);
  kit.box(g, [0.25, 0.2, 0.5], 0xf0b8a8, [1.62, 1.02, 0]);
  for (const [x, z] of [[0.75, 0.3], [0.75, -0.3], [-0.75, 0.3], [-0.75, -0.3]]) kit.box(g, [0.2, 0.6, 0.2], 0x3a2e28, [x, 0, z]);
  parent.add(g); return g;
}
