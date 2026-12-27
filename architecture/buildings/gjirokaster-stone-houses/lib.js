// Gjirokaster helpers: the steep hillside, the town of kule tower houses, the hero house with its
// slab-by-slab stone roof, rain/snow/smoke, goats. 1 unit = 1 m. Uphill = -z, downhill = +z.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// hero house: ground floor 0..5 (fortress), middle 5..8.4 (winter), top 8.4..11.6 (summer), roof above
export const HW = 10, G1 = 5, G2 = 8.4, G3 = 11.6, ROOF_H = 3.6, EAVE = 6.4;
export const LANE_DN = 0, LANE_UP = 5;          // downhill lane (z 5..11) and uphill lane (z -11..-5)
export const RIDGE_Y = 62, RIVER_Z = 175, VALLEY_Y = -66;

// raw hillside: steady slope, steeper to the castle ridge, flat valley floor with river
function rawH(x, z) {
  let y;
  if (z > 5) y = -0.5 * (z - 5) * (1 - 0.25 * sm(60, 140, z));
  else y = -0.5 * (z - 5);
  if (z > 140) y = Math.max(VALLEY_Y, y);
  y = Math.max(y, VALLEY_Y);
  const yv = -0.5 * 135 * (1 - 0.25) ;
  if (z > 120) y = y + (VALLEY_Y - y) * sm(120, 150, z);
  if (z > 215) y = VALLEY_Y + (z - 215) * 0.35 * sm(215, 260, z);
  if (z < -50) y = 27.5 + (RIDGE_Y - 27.5) * sm(-50, -95, z) + 0 * yv;
  if (z < -135) y = RIDGE_Y - (-135 - z) * 0.7;
  y += 1.2 * Math.sin(x * 0.07 + z * 0.05) + 0.8 * Math.sin(z * 0.11 - x * 0.04);
  return y;
}
export function height(x, z) {
  let y = rawH(x, z);
  const ax = 1 - sm(34, 46, Math.abs(x));
  // the two lanes beside the hero house
  const kd = (1 - sm(11, 13, z)) * sm(3.5, 5, z) * ax;
  y = y + (LANE_DN - y) * kd;
  const ku = sm(-13, -11, z) * (1 - sm(-5, -3.5, z)) * ax;
  y = y + (LANE_UP - y) * ku;
  // the hero house is dug into the slope: flat floor inside its footprint
  const kh = (1 - sm(5.4, 6.4, Math.abs(x))) * (1 - sm(5.4, 6.4, Math.abs(z)));
  y = y + (0 - y) * kh;
  return y;
}

const STONE = [0xb7b0a3, 0xa8a196, 0xc3bcae, 0x9d978c];
const GRASS = [0x9aa86a, 0x8b9d5e, 0xa7b277, 0x7f9257];
const LANEC = [0xcfc6b4, 0xbdb4a2, 0xd8cfbc];
function faceColor(c, x, y, z, ny) {
  const hh = hash(Math.floor((x + 3000) / 3), Math.floor((z + 3000) / 3));
  if ((Math.abs(x) < 40 && ((z > 5 && z < 11.5) || (z > -11.5 && z < -5))) || (Math.abs(x) < 6 && z > 12 && z < 140)) return c.copy(new THREE.Color(LANEC[Math.floor(hh * 3)]));
  if (Math.abs(z - RIVER_Z) < 30 && y < VALLEY_Y + 2) return c.setHex(GRASS[Math.floor(hh * 4)]).lerp(new THREE.Color(0xc8c08a), 0.3);
  if (ny < 0.72) return c.setHex(STONE[Math.floor(hh * 4)]);
  c.setHex(GRASS[Math.floor(hh * 4)]); if (hh > 0.7) c.lerp(new THREE.Color(0xb9ae94), 0.5);
  return c;
}
export function terrain(parent) {
  const xs = [], zs = [];
  const axis = (lim, near, step, far) => { const out = []; for (let v = -lim; v <= lim; ) { out.push(v); v += Math.abs(v) < near ? step : far; } return out; };
  for (const v of axis(900, 60, 1.5, 6)) xs.push(v);
  for (let v = -420; v <= 700; ) { zs.push(v); v += (v > -30 && v < 30) ? 1 : (v > -160 && v < 260) ? 3 : 10; }
  const H = zs.map(z => xs.map(x => height(x, z)));
  const pos = [];
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const a = [xs[i], H[j][i], zs[j]], b = [xs[i + 1], H[j][i + 1], zs[j]], c = [xs[i], H[j + 1][i], zs[j + 1]], d = [xs[i + 1], H[j + 1][i + 1], zs[j + 1]];
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    faceColor(c, (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3, n.getY(f));
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// instanced generic: list of matrices + colours
function inst(parent, geo, color, n, opts = {}) {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: !!opts.flat }), n);
  m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = new THREE.Vector3(), _P = new THREE.Vector3(), _E = new THREE.Euler(0, 0, 0, 'YXZ'), _C = new THREE.Color();

// Town of kule: list of {x, z, y, w, d, hb, hm, ht, r}. set(i, k) scales each house from its base.
export function town(parent, list) {
  const n = list.length, box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const base = inst(parent, box, 0xffffff, n), mid = inst(parent, box, 0xffffff, n), top = inst(parent, box, 0xffffff, n);
  const roof = inst(parent, new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), 0xffffff, n, { flat: true });
  const win = inst(parent, box, 0x3b3631, n * 2, { cast: false }), balc = inst(parent, box, 0x7a5636, n);
  const BT = [0xb3ab9c, 0xa69f92, 0xbfb7a7, 0x9c968a], TT = [0xf1ece1, 0xe9e2d3, 0xf5f1e8, 0xdcd3c1], RT = [0x8d8f91, 0x7f8285, 0x9a9b9b, 0x86898b];
  const set = (i, k = 1) => {
    const h = list[i], kk = Math.max(0.001, k), y0 = h.y - 6;
    _E.set(0, h.r, 0); _Q.setFromEuler(_E);
    const put = (m, j, w, hh, d, y, ox = 0, oz = 0) => { const c = Math.cos(h.r), s = Math.sin(h.r); _S.set(w * kk, hh * kk, d * kk); _P.set(h.x + (ox * c + oz * s) * kk, y0 + (y - y0) * kk, h.z + (-ox * s + oz * c) * kk); _M.compose(_P, _Q, _S); m.setMatrixAt(j, _M); };
    put(base, i, h.w, h.hb + 6, h.d, y0);
    put(mid, i, h.w * 0.98, h.hm, h.d * 0.98, h.y + h.hb);
    put(top, i, h.w * 1.08, h.ht, h.d * 1.08, h.y + h.hb + h.hm);
    put(roof, i, (h.w * 1.08 + 1.4), h.w * 0.42, (h.d * 1.08 + 1.4), h.y + h.hb + h.hm + h.ht);
    put(win, i * 2, h.w * 1.1, h.ht * 0.36, h.d * 0.7, h.y + h.hb + h.hm + h.ht * 0.35);
    put(win, i * 2 + 1, h.w * 0.5, h.hm * 0.25, h.d * 1.01, h.y + h.hb + h.hm * 0.4);
    put(balc, i, h.w * 0.6, 0.35, 1.4, h.y + h.hb + h.hm, 0, h.d * 0.54 + 0.7);
  };
  list.forEach((h, i) => { set(i); base.setColorAt(i, _C.setHex(BT[i % 4])); mid.setColorAt(i, _C.setHex(BT[(i + 1) % 4])); top.setColorAt(i, _C.setHex(TT[(i * 3) % 4])); roof.setColorAt(i, _C.setHex(RT[(i * 7) % 4])); });
  const dirty = () => { for (const m of [base, mid, top, roof, win, balc]) m.instanceMatrix.needsUpdate = true; };
  return { set, dirty, n, meshes: [base, mid, top, roof] };
}

// Hero roof: pyramid of overlapping stone slabs. Big slabs at the eaves, small at the top.
export function slabRoof(parent, y0 = G3, half = EAVE, rise = ROOF_H) {
  const a = Math.atan2(rise, half), L = Math.hypot(rise, half), R = 8, slabs = [];
  for (let f = 0; f < 4; f++) for (let r = 0; r < R; r++) {
    const s0 = (r / R) * L, s1 = ((r + 1) / R) * L, sc = (s0 + s1) / 2;
    const w = half * (1 - sc / L) + 0.3, sz = 1.45 - 0.85 * (r / (R - 1));
    const nn = Math.max(1, Math.round((2 * w) / sz)), sw = (2 * w) / nn;
    for (let q = 0; q < nn; q++) {
      const u = -w + sw * (q + 0.5);
      slabs.push({ f, r, u, sc, sw: sw * 0.96, sd: (s1 - s0) * 1.35, size: sz, jit: hash(f * 100 + r, q) });
    }
  }
  const n = slabs.length;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true, transparent: true }), n);
  mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
  const TONES = [0x8e9193, 0x7d8184, 0x9b9d9c, 0x878a8a, 0xa3a39f];
  slabs.forEach((o, i) => mesh.setColorAt(i, _C.setHex(TONES[Math.floor(o.jit * 5)])));
  // set(i, k, lift, sizeK): k = scale (0 hidden), lift = metres above its seat
  const set = (i, k = 1, lift = 0, sizeK = 1) => {
    const o = slabs[i], fa = o.f * Math.PI / 2, d = half - o.sc * Math.cos(a), y = y0 + o.sc * Math.sin(a) + 0.12;
    const c = Math.cos(fa), s = Math.sin(fa), lx = o.u, lz = d;
    _E.set(a + (o.jit - 0.5) * 0.06, fa, (o.jit - 0.5) * 0.08); _Q.setFromEuler(_E);
    const kk = Math.max(0.001, k);
    _S.set(o.sw * kk * sizeK, 0.16 * kk, o.sd * kk * sizeK);
    _P.set(lx * c + lz * s, y + lift, -lx * s + lz * c); _M.compose(_P, _Q, _S); mesh.setMatrixAt(i, _M);
  };
  slabs.forEach((_, i) => set(i));
  // solid core under the slabs so no gaps show
  const core = new THREE.Mesh(new THREE.ConeGeometry(half * Math.SQRT2 - 0.1, rise - 0.05, 4).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0x5f6264, roughness: 0.95, flatShading: true }));
  core.position.y = y0 + (rise - 0.05) / 2; core.castShadow = true; parent.add(core);
  return { mesh, slabs, set, n, core, R, a, L, dirty: () => (mesh.instanceMatrix.needsUpdate = true) };
}

// simple goat (white/brown) facing +x
export function goat(parent, color = 0xefe9dc) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), dk = new THREE.MeshStandardMaterial({ color: 0x3a332c });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.5), m); b.position.y = 0.75; g.add(b);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.32), m); h.position.set(0.66, 1.1, 0); g.add(h);
  for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 5), dk); horn.position.set(0.6, 1.38, 0.09 * s); horn.rotation.z = 0.5; g.add(horn); }
  const legs = [];
  for (const [x, z] of [[0.4, 0.17], [0.4, -0.17], [-0.4, 0.17], [-0.4, -0.17]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), dk); l.position.set(x, 0.25, z); g.add(l); legs.push(l); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 10 + (i % 2 ? 0 : Math.PI)) * 0.45));
  parent.add(g); return g;
}

// falling particles in a box (rain = streaks, snow = flakes). update(t, on)
export function precip(parent, center, size, n, { snow = false, speed = 40, color = 0xdde8f2 } = {}) {
  const rr = (i, k) => hash(i * 7 + k, 31 + k);
  const base = []; for (let i = 0; i < n; i++) base.push([center[0] + (rr(i, 1) - 0.5) * size[0], rr(i, 2) * size[1], center[2] + (rr(i, 3) - 0.5) * size[2]]);
  let obj, arr, geo;
  if (snow) {
    obj = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), n); obj.frustumCulled = false;
  } else {
    arr = new Float32Array(n * 6); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8 })); obj.frustumCulled = false;
  }
  parent.add(obj); obj.visible = false;
  return {
    obj,
    update(t, on) {
      obj.visible = on; if (!on) return;
      for (let i = 0; i < n; i++) {
        const [x0, y0, z0] = base[i];
        const y = center[1] + (((y0 - t * speed) % size[1]) + size[1]) % size[1];
        const x = x0 + (snow ? Math.sin(t * 1.3 + i) * 0.6 : 0);
        if (snow) { _P.set(x, y, z0); _M.makeTranslation(_P.x, _P.y, _P.z); obj.setMatrixAt(i, _M); }
        else arr.set([x, y, z0, x - 0.15, y + 1.4, z0], i * 6);
      }
      if (snow) obj.instanceMatrix.needsUpdate = true; else geo.attributes.position.needsUpdate = true;
    },
  };
}

// puffs (dust / smoke): add(t, pos, size, {rise, life, color})
export function puffs(parent) {
  const geo = new THREE.IcosahedronGeometry(1, 1), list = [];
  return {
    add(t, pos, size = 2, { rise = 2, life = 2, color = 0xd9cdb4, n = 5, spread = 1 } = {}) {
      for (let i = 0; i < n; i++) {
        const k = list.length, m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.6, roughness: 1, depthWrite: false }));
        m.visible = false; parent.add(m);
        list.push({ m, t: t + i * 0.06, p: pos.clone().add(new THREE.Vector3((hash(k, 1) - 0.5) * size * spread, hash(k, 2) * size * 0.4, (hash(k, 3) - 0.5) * size * spread)), size, rise, life });
      }
    },
    update(t) {
      list.forEach(o => {
        const d = t - o.t; o.m.visible = d >= 0 && d < o.life; if (!o.m.visible) return;
        const k = d / o.life; o.m.scale.setScalar(o.size * (0.35 + 0.9 * Math.sqrt(k))); o.m.position.copy(o.p); o.m.position.y += d * o.rise; o.m.material.opacity = 0.6 * (1 - k);
      });
    },
  };
}

// instanced trees [x, y, z, s, kind] kind 1 = cypress
export function trees(parent, list) {
  const n = list.length;
  const trunk = inst(parent, new THREE.CylinderGeometry(0.14, 0.2, 1.6, 5).translate(0, 0.8, 0), 0x6e5236, n);
  const crown = inst(parent, new THREE.IcosahedronGeometry(1.2, 0).translate(0, 2.2, 0), 0xffffff, n, { flat: true });
  const TONES = [0x5d7d3c, 0x6b8a45, 0x4f6e35, 0x75924d];
  list.forEach(([x, y, z, s, k], i) => {
    _E.set(0, (i * 2.399) % 6.28, 0); _Q.setFromEuler(_E);
    if (k === 1) _S.set(s * 0.55, s * 2.0, s * 0.55); else _S.set(s * 1.1, s * 0.9, s * 1.1);
    _P.set(x, y - 0.2, z); _M.compose(_P, _Q, _S); trunk.setMatrixAt(i, _M); crown.setMatrixAt(i, _M); crown.setColorAt(i, _C.setHex(k === 1 ? 0x3f5a2e : TONES[i % 4]));
  });
}

// scattered cobbles on a strip
export function cobbles(parent, n, x0, x1, z0, z1, yf, seed = 1) {
  const m = inst(parent, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 0xffffff, n, { cast: false });
  const C = [0xc9bfa9, 0xb3a991, 0xd6ccb6, 0xa49a84, 0xbfb59d];
  for (let i = 0; i < n; i++) {
    const x = x0 + hash(i, seed) * (x1 - x0), z = z0 + hash(i, seed + 1) * (z1 - z0), s = 0.35 + hash(i, seed + 2) * 0.3;
    _E.set(0, hash(i, seed + 3) * 3, 0); _Q.setFromEuler(_E); _S.set(s, 0.1, s * 0.8); _P.set(x, yf(x, z) - 0.02, z);
    _M.compose(_P, _Q, _S); m.setMatrixAt(i, _M); m.setColorAt(i, _C.setHex(C[Math.floor(hash(i, seed + 4) * 5)]));
  }
  return m;
}
