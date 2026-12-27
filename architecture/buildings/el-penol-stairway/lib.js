// El Penol helpers: the granite monolith (a lathe around the y axis, base at y = 0, cut at the summit
// platform), the vertical crack on its +z face, the zigzag stairs cast into that crack, and the
// reservoir landscape around it. 1 unit = 1 m.
import * as THREE from 'three';

export const TOP = 194;          // summit platform height
export const R0 = 85;            // base radius
export const WH = 7;             // crack half width (tangential, m)
export const DP = 9;             // crack depth (m)
export const LAKE = -24;         // reservoir level
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// rock profile radius at height y (a tall rounded loaf)
export const rProf = y => R0 * Math.pow(Math.max(0.0001, 1 - Math.pow(clamp(y, 0, 200) / 200, 3.2)), 0.45) + (y < 0 ? -y * 0.6 : 0);
// crack depth factor across the crack (u = tangential distance from the crack axis) and along height
export const gU = u => 1 - sm(WH - 0.7, WH + 1.1, Math.abs(u));
export const fY = y => 1 - sm(180, TOP - 0.5, y);
const bump = (th, y) => 0.016 * Math.sin(5 * th + y * 0.03) + 0.011 * Math.sin(11 * th - y * 0.07 + 1.3) + 0.006 * Math.sin(23 * th + y * 0.19);
// radius of the rock surface at angle th / height y (outside the crack)
export const surfR = (th, y) => rProf(y) * (1 + bump(th, y));
// world point on the rock surface (th from +z toward +x), with an outward offset
export const surfPt = (th, y, off = 0) => { const r = surfR(th, y) + off; return [r * Math.sin(th), y, r * Math.cos(th)]; };
// point inside the crack: tangential u, height y, radial offset from the crack floor
export const crackPt = (u, y, off = 0) => {
  const r = rProf(y), th = u / r, rad = r - DP * fY(y) + off;
  return [rad * Math.sin(th), y, rad * Math.cos(th)];
};
export const crackTh = (u, y) => u / rProf(y);

// ---------- the rock ----------
const GRAN = [0xb9b7b0, 0xaeaca4, 0xc4c1b8, 0xa6a39b, 0xbdb9ae].map(h => new THREE.Color(h));
export function rock(parent) {
  const us = [];
  for (let u = -24; u <= 24.001;) { us.push(u); const a = Math.abs(u); u += a > 9.5 ? 2.2 : a > 5.6 ? 0.45 : 1.4; }
  const NO = 70, ys = [-6];
  for (let y = 0; y < TOP; y += 2.4) ys.push(y);
  ys.push(TOP);
  const cols = [];                          // each column: fn(y) -> [th, depth]
  for (let k = NO; k >= 1; k--) cols.push(y => { const te = 24 / rProf(y); return [-(te + (Math.PI - te) * k / NO), 0]; });
  for (const u of us) cols.push(y => [u / rProf(y), DP * gU(u) * fY(y), u]);
  for (let k = 1; k <= NO; k++) cols.push(y => { const te = 24 / rProf(y); return [te + (Math.PI - te) * k / NO, 0]; });
  const nc = cols.length, nr = ys.length;
  const G = [];
  for (let j = 0; j < nr; j++) {
    const y = ys[j], row = [];
    for (let i = 0; i < nc; i++) {
      const [th, d, u] = cols[i](y);
      const inCrack = u !== undefined ? gU(u) : 0;
      const r = rProf(y) * (1 + bump(th, y) * (1 - inCrack)) - d;
      row.push([r * Math.sin(th), y, r * Math.cos(th), d]);
    }
    G.push(row);
  }
  const P = [], C = [], c = new THREE.Color();
  for (let j = 0; j < nr - 1; j++) for (let i = 0; i < nc - 1; i++) {
    const a = G[j][i], b = G[j][i + 1], cc = G[j + 1][i], d = G[j + 1][i + 1];
    const tris = [[a, b, cc], [b, d, cc]];
    tris.forEach((tri, q) => {
      for (const v of tri) P.push(v[0], v[1], v[2]);
      const y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, dep = Math.max(tri[0][3], tri[1][3], tri[2][3]);
      const bin = Math.floor(i / 2), h = hash(bin, 7), hy = hash(i, Math.floor(y / 9));
      c.copy(GRAN[Math.floor(hash(i * 3 + q, j) * 5)]);
      if (h > 0.72 && y > 20 + 60 * hash(bin, 3) && y < 120 + 70 * hash(bin, 5)) c.multiplyScalar(0.62 + 0.12 * hy);   // dark rain streaks
      else if (hy > 0.86) c.multiplyScalar(1.1);
      if (dep > 1.5) c.multiplyScalar(0.72);                // shadowy crack interior
      if (y < 4) c.lerp(new THREE.Color(0x7d8a5c), 0.35);   // moss at the foot
      for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// a patch hugging the rock surface (for paint / glow overlays): th range, y range, outward offset
export function surfPatch(parent, [th0, th1], [y0, y1], off, material, nTh = 24, nY = 24) {
  const P = [], UV = [];
  for (let j = 0; j < nY; j++) for (let i = 0; i < nTh; i++) {
    const q = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    for (const [a, b] of q) {
      const th = th0 + (th1 - th0) * a / nTh, y = y0 + (y1 - y0) * b / nY;
      P.push(...surfPt(th, y, off)); UV.push(a / nTh, b / nY);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); parent.add(m); return m;
}

// ---------- stairs ----------
// One zigzag stair: flights across the crack. Returns step list [{x,y,z,th,f}] and walk path points.
export function stairPlan({ y0 = 0.3, y1 = TOP + 0.2, flights = 19, per = 36, L = 5.2, off = 1.2, dir0 = 1 }) {
  const n = flights * per, rise = (y1 - y0) / n, steps = [], landings = [];
  for (let f = 0; f < flights; f++) {
    const dir = f % 2 ? -dir0 : dir0;
    for (let i = 0; i < per; i++) {
      const u = -L * dir + dir * (i + 0.5) * (2 * L / per), y = y0 + (f * per + i + 1) * rise;
      const p = crackPt(u, y, off);
      steps.push({ x: p[0], y, z: p[2], th: crackTh(u, y), f, u });
    }
    const ue = L * dir + dir * 0.8, ye = y0 + (f + 1) * per * rise, pe = crackPt(ue, ye, off);
    landings.push({ x: pe[0], y: ye, z: pe[2], th: crackTh(ue, ye), f });
  }
  return { steps, landings, rise, per, flights, L, off };
}

// Instanced blocks for a stair plan. tread = tangential size; depth = radial width
export function stairMesh(parent, plan, depth, color) {
  const n = plan.steps.length + plan.landings.length;
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color(color);
  const items = [...plan.steps.map(s => ({ ...s, w: 2 * plan.L / plan.per + 0.02, land: false })), ...plan.landings.map(s => ({ ...s, w: 1.7, land: true }))];
  const set = (i, k) => {
    const it = items[i], kk = Math.max(0.001, k);
    Q.setFromAxisAngle(Y, it.th); const z0 = k < 0.01 ? 0.0001 : 1; S.set(it.w * z0, 0.7 * kk, depth * z0); Pv.set(it.x, it.y - 0.35 * kk, it.z); M.compose(Pv, Q, S); m.setMatrixAt(i, M);
  };
  items.forEach((it, i) => { set(i, 1); m.setColorAt(i, c); });
  m.castShadow = true; m.receiveShadow = true; parent.add(m);
  const col = new THREE.Color();
  return {
    m, items,
    show(i, k) { set(i, k); },
    tint(i, hex) { m.setColorAt(i, col.setHex(hex)); },
    flush() { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; },
  };
}

// walk path along a plan: s in 0..1 -> [x, y, z, facing]
export function walker(plan) {
  const pts = [];
  plan.steps.forEach((s, i) => { pts.push([s.x, s.y, s.z]); if ((i + 1) % plan.per === 0) { const l = plan.landings[s.f]; pts.push([l.x, l.y, l.z]); } });
  return (s) => {
    const k = clamp(s) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i;
    const a = pts[i], b = pts[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, Math.atan2(b[0] - a[0], b[2] - a[2])];
  };
}

// ---------- landscape ----------
const nz = (x, z) => 0.55 * Math.sin(x * 0.0071 + z * 0.0043 + 1.1) + 0.45 * Math.sin(z * 0.0093 - x * 0.0031 + 2.3) + 0.3 * Math.sin(x * 0.019 + z * 0.015) + 0.22 * Math.sin(z * 0.027 - x * 0.021 + 0.7) + 0.12 * Math.sin(x * 0.051 + z * 0.043);
export function height(x, z) {
  const d = Math.hypot(x, z);
  const far = LAKE + 3 + 30 * nz(x, z) + 30 * sm(1300, 2200, d);
  const near = -0.2 - 0.004 * Math.max(0, d - 90) * 1;
  const k = sm(150, 360, d);
  return near * (1 - k) + far * k;
}
const GRN = [0x79a552, 0x6e9a4a, 0x86b05c, 0x6a9145].map(h => new THREE.Color(h));
export function terrain(parent) {
  const N = 220, S = 4400, pos = [];
  const ax = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; ax.push(Math.sign(t) * Math.pow(Math.abs(t), 1.6) * S / 2); }
  const H = ax.map(z => ax.map(x => height(x, z)));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = [ax[i], H[j][i], ax[j]], b = [ax[i + 1], H[j][i + 1], ax[j]], c = [ax[i], H[j + 1][i], ax[j + 1]], d = [ax[i + 1], H[j + 1][i + 1], ax[j + 1]];
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, x = p.getX(f), z = p.getZ(f), d = Math.hypot(x, z);
    if (y < LAKE + 2.2 && d > 140) c.setHex(0xb9835a);                       // red-earth banks
    else if (d < 118) c.setHex(0xcfc6b4);                                     // paved plaza at the foot
    else c.copy(GRN[Math.floor(hash(Math.floor((x + 9e3) / 23), Math.floor((z + 9e3) / 23)) * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; parent.add(m); return m;
}

// instanced trees: list of [x, y, z, s]
export function forest(parent, list) {
  const cone = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.95 }), list.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color();
  const T = [0x4f7d3a, 0x5c8a40, 0x3f6e34, 0x6b9548];
  list.forEach(([x, y, z, s], i) => { S.set(s, s * 1.3, s); P.set(x, y + s * 0.9, z); M.compose(P, Q, S); cone.setMatrixAt(i, M); cone.setColorAt(i, c.setHex(T[i % 4])); });
  cone.castShadow = true; cone.receiveShadow = true; parent.add(cone); return cone;
}

// Arrow from a to b (copied pattern from the Bonifacio project)
export function arrow(kit, parent, color, r = 0.5) {
  const g = new THREE.Group(); parent.add(g);
  const mat = kit.mat(color, { unique: true, emissive: color, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, r * 4.5, 12).translate(0, r * 2.25, 0), mat);
  g.add(shaft, head);
  g.userData.set = (a, b, k = 1) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length() * Math.max(0.001, k);
    g.position.copy(A); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const hl = r * 4.5, sl = Math.max(0.001, L - hl); shaft.scale.y = sl; head.position.y = sl; g.visible = k > 0.01;
  };
  return g;
}

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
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
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// HUD label at a fixed screen height (yFrac from top)
export function hud(cam, sprite, yFrac, hFrac, xFrac = 0.5, d = 12) {
  const aspect = 9 / 16;
  const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), tanV = tanH / aspect;
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const halfV = d * tanV, halfH = d * tanH;
  sprite.position.copy(cam.position).addScaledVector(f, d).addScaledVector(u, (0.5 - yFrac) * 2 * halfV).addScaledVector(r, (xFrac - 0.5) * 2 * halfH);
  const b = sprite.userData.baseScale;
  return (hFrac * 2 * halfV) / b.y;
}
