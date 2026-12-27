// Civita di Bagnoregio helpers: the tuff mesa on its clay badlands, the two stream valleys, the clay spine
// to Bagnoregio, instanced houses/trees, falling chunks, dust and a canvas screen. 1 unit = 1 m.
// Mesa centred on the origin, long axis along X, town level y = 0. th = atan2(z, x).
import * as THREE from 'three';

export const A = 78, B = 44;              // mesa half axes
export const TUFF = -36, FLOOR = -100, OUTER = -24;
export const STREAM_S = 185;              // stream ring distance beyond the rim
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function rimR(th) {
  const e = A * B / Math.sqrt((B * Math.cos(th)) ** 2 + (A * Math.sin(th)) ** 2);
  return e * (1 + 0.05 * Math.sin(3 * th + 1) + 0.035 * Math.sin(7 * th + 2) + 0.02 * Math.sin(13 * th));
}
export const GX = rimR(0);                 // east rim (gate) x
export const sOut = (x, z) => Math.hypot(x, z) - rimR(Math.atan2(z, x));
// cliff: s(y) on the tuff face for -36 < y < 0
export const cliffS = y => 7 * Math.pow(clamp(-y / 36), 1 / 0.8);
// point on the cliff face at angle th, height y, pushed out by off
export function cliffAt(th, y, off = 0) { const r = rimR(th) + cliffS(y) + off; return new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r); }

function prof(s) {
  if (s <= 0) return 0;
  if (s <= 7) return TUFF * Math.pow(s / 7, 0.8);
  if (s <= 120) return TUFF + (FLOOR - TUFF) * Math.pow((s - 7) / 113, 0.75);
  if (s <= 250) return FLOOR;
  if (s <= 300) return FLOOR + (OUTER - FLOOR) * sm(250, 300, s);
  return OUTER;
}
// spine (eroded clay ridge) towards Bagnoregio along z = 0, x > GX
export function spineTop(x) {
  const a = -34 - 24 * sm(GX, GX + 45, x), b = OUTER - 2;
  return a + (b - a) * sm(GX + 200, GX + 300, x) + 4 * Math.sin(x / 23) * sm(GX + 30, GX + 60, x) * (1 - sm(GX + 220, GX + 280, x));
}
export function height(x, z) {
  const th = Math.atan2(z, x), s = Math.hypot(x, z) - rimR(th);
  let y = prof(s);
  const u = th * (rimR(th) + Math.max(0, s));
  const gul = (Math.pow(Math.abs(Math.sin(u * 0.075 + s * 0.02)), 0.6) - 0.6) * 7 + 2.2 * Math.sin(u * 0.21 + s * 0.13);
  y += gul * sm(9, 22, s) * (1 - sm(105, 125, s));
  y += gul * 0.8 * sm(252, 262, s) * (1 - sm(288, 299, s));
  if (s > 120 && s < 250) {
    y += 1.2 * Math.sin(x * 0.05 + z * 0.03) + 0.8 * Math.sin(z * 0.09 - x * 0.04);
    const ds = Math.abs(s - STREAM_S); if (ds < 7) y -= 2.4 * (1 - sm(3, 7, ds));
  }
  if (s > 300) y += 0.8 * Math.sin(x * 0.03) * Math.sin(z * 0.04);
  if (x > GX - 10 && Math.abs(z) < 120 && s > 3) {
    const top = spineTop(Math.max(x, GX));
    y = Math.max(y, top - 1.15 * Math.abs(z) - 0.012 * z * z + 1.2 * Math.sin(x * 0.4 + z));
  }
  return y;
}

const TUFFC = [0xd4a86a, 0xc39a5f, 0xdcb57a, 0xb88c55, 0xcda36b, 0xe0bd85].map(h => new THREE.Color(h));
const CLAY = [0xbdb8ad, 0xaeaaa0, 0xc8c4ba, 0xa19e95, 0xb6b2a6].map(h => new THREE.Color(h));
const SCRUB = [0x8a9a5c, 0x7c8f52, 0x96a464].map(h => new THREE.Color(h));
const FIELD = [0xb9c27a, 0xa7b96a, 0x9fb064, 0xc8c288, 0x93a95e].map(h => new THREE.Color(h));
const TOWNG = [0xb39c7b, 0xa99273, 0xbda784].map(h => new THREE.Color(h));
function faceColor(c, x, y, z, ny) {
  const th = Math.atan2(z, x), s = Math.hypot(x, z) - rimR(th), hh = hash(Math.floor((x + 3000) / 3), Math.floor((z + 3000) / 3));
  if (s < 0.2 && y > -1) return c.copy(TOWNG[Math.floor(hh * 3)]);
  if (y > TUFF - 1.5 && ny < 0.75 && s < 12) {
    const band = Math.floor((y + 0.9 * Math.sin(th * 23) + 200) / 2.4);
    c.copy(TUFFC[band % 6]); if (hash(band, Math.floor(th * 60)) > 0.8) c.multiplyScalar(0.82); return c;
  }
  if (s > 300 || (y > OUTER - 2 && ny > 0.8 && s > 260)) return c.copy(FIELD[Math.floor(hash(Math.floor((x + 3000) / 50), Math.floor((z + 3000) / 40)) * 5)]);
  if (s > 120 && s < 250 && ny > 0.85) return c.copy(hh > 0.6 ? SCRUB[Math.floor(hh * 7) % 3] : FIELD[Math.floor(hh * 9) % 5]);
  if (s > 255 && ny < 0.8 && y > OUTER - 14) { c.copy(TUFFC[Math.floor((y + 200) / 2.4) % 6]); return c; }
  c.copy(CLAY[Math.floor(hh * 5)]);
  if (ny > 0.9 && hh > 0.55) c.lerp(SCRUB[0], 0.5);
  return c;
}
function colorize(g) {
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3;
    faceColor(c, x, y, z, n.getY(f));
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// Polar mesh for the mesa, cliff and clay apron (fine near the cliff), plus a grid for everything else.
export function terrain(parent) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
  const nTh = 420, rings = [];
  for (const f of [0.0, 0.35, 0.6, 0.8, 0.92, 0.975]) rings.push({ f });
  for (const s of [0, 0.25, 0.7, 1.3, 2.0, 2.8, 3.7, 4.6, 5.5, 6.3, 7, 8.5, 11, 14, 18, 23, 29, 36, 44, 53, 63, 74, 86, 99, 112, 124, 136]) rings.push({ s });
  const V = rings.map(rg => { const row = []; for (let i = 0; i <= nTh; i++) {
    const th = -Math.PI + (i / nTh) * Math.PI * 2, R = rimR(th);
    let r, y;
    if (rg.f !== undefined) { r = R * rg.f; y = 0; }
    else {
      const s = rg.s; let jit = 0;
      if (s > 0.1 && s < 7.5) jit = 0.9 * Math.sin(th * 97 + s) + 0.6 * Math.sin(th * 41 + s * 1.7) + 0.4 * Math.sin(th * 211);
      r = R + s + jit; y = height(Math.cos(th) * (R + s), Math.sin(th) * (R + s));
      if (s > 0.1 && s < 7.5) y = TUFF * Math.pow(s / 7, 0.8);
    }
    row.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  } return row; });
  const pos = [], pos2 = [], jCut = rings.findIndex(r => r.s === 8.5);
  for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < nTh; i++) {
    const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i], d = V[j + 1][i + 1];
    (j < jCut ? pos : pos2).push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); colorize(g);
  const mesa = new THREE.Mesh(g, mat); mesa.castShadow = mesa.receiveShadow = true; parent.add(mesa);
  const landMat = mat.clone();
  const ga = new THREE.BufferGeometry(); ga.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); ga.computeVertexNormals(); colorize(ga);
  const apron = new THREE.Mesh(ga, landMat); apron.castShadow = apron.receiveShadow = true; parent.add(apron);

  const axis = (lim, bands) => { const out = new Set(); for (const sg of [-1, 1]) { let v = 0; while (v <= lim) { out.add(sg * v); v += bands.find(b => v < b[0])?.[1] ?? 80; } } return [...out].sort((a, b) => a - b); };
  const xs = axis(2400, [[460, 3], [800, 10], [1200, 30]]), zs = axis(2400, [[400, 3], [800, 10], [1200, 30]]);
  const H = zs.map(z => xs.map(x => height(x, z) - (sOut(x, z) < 134 ? 0.8 : 0)));
  const gp = [];
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    if (sOut(xs[i], zs[j]) < 110 && sOut(xs[i + 1], zs[j + 1]) < 110 && sOut(xs[i + 1], zs[j]) < 110 && sOut(xs[i], zs[j + 1]) < 110) continue;
    const a = [xs[i], H[j][i], zs[j]], b = [xs[i + 1], H[j][i + 1], zs[j]], c = [xs[i], H[j + 1][i], zs[j + 1]], d = [xs[i + 1], H[j + 1][i + 1], zs[j + 1]];
    gp.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g2.computeVertexNormals(); colorize(g2);
  const land = new THREE.Mesh(g2, landMat); land.castShadow = land.receiveShadow = true; parent.add(land);
  return { mesa, land, mat };
}

// the two streams on the valley floor (a ring at STREAM_S, open at the spine)
export function streams(parent) {
  const wm = new THREE.MeshStandardMaterial({ color: 0x6fb3d2, roughness: 0.3, metalness: 0.1 });
  const foamM = new THREE.MeshStandardMaterial({ color: 0xeaf6fb, roughness: 0.5 });
  const arcs = [[0.16 * Math.PI, Math.PI], [-Math.PI, -0.16 * Math.PI]];
  const pt = th => { const r = rimR(th) + STREAM_S; return new THREE.Vector3(Math.cos(th) * r, FLOOR - 1.1, Math.sin(th) * r); };
  const foam = [];
  arcs.forEach(([a0, a1], k) => {
    const n = 200, pos = [];
    for (let i = 0; i < n; i++) {
      const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
      const p0 = pt(t0), p1 = pt(t1), d0 = new THREE.Vector3(Math.cos(t0), 0, Math.sin(t0)), d1 = new THREE.Vector3(Math.cos(t1), 0, Math.sin(t1));
      const w = 3.6;
      const A0 = p0.clone().addScaledVector(d0, -w), B0 = p0.clone().addScaledVector(d0, w), A1 = p1.clone().addScaledVector(d1, -w), B1 = p1.clone().addScaledVector(d1, w);
      pos.push(A0.x, A0.y, A0.z, A1.x, A1.y, A1.z, B0.x, B0.y, B0.z, B0.x, B0.y, B0.z, A1.x, A1.y, A1.z, B1.x, B1.y, B1.z);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, wm); m.receiveShadow = true; m.material.side = THREE.DoubleSide; parent.add(m);
    for (let i = 0; i < 90; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 0.45), foamM); parent.add(f); foam.push({ f, k, a0, a1, ph: i / 90, off: (hash(i, k) - 0.5) * 5 }); }
  });
  return {
    pt,
    update(t) {
      foam.forEach(o => {
        const u = ((o.ph + t * 0.006) % 1 + 1) % 1, th = o.k ? o.a1 - (o.a1 - o.a0) * u : o.a0 + (o.a1 - o.a0) * u;
        const p = pt(th), d = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
        p.addScaledVector(d, o.off); o.f.position.set(p.x, FLOOR - 1.0, p.z); o.f.rotation.y = -th + Math.PI / 2;
      });
    },
  };
}

// Instanced stone houses with terracotta roofs: list of [x, y, z, w, h, d, rotY]
export function houses(parent, list, tones) {
  const n = list.length;
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), n);
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x3e3a36, roughness: 0.6 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const WT = tones || [0xc9a774, 0xbf9b68, 0xd2b383, 0xb48f5f, 0xcfae7e, 0xa98a62], RT = [0xb5583a, 0xa9533a, 0xc0623b, 0x9c4c35];
  const set = (i, k = 1, dy = 0, jx = 0, jz = 0) => {
    const [x, y, z, w, h, d, r] = list[i]; const kk = Math.max(0.001, k);
    E.set(0, r, 0); Q.setFromEuler(E);
    S.set(w * kk, h * kk, d * kk); Pv.set(x + jx, y + dy, z + jz); M.compose(Pv, Q, S); walls.setMatrixAt(i, M);
    S.set(w * 1.35 * kk, Math.min(w, d) * 0.38 * kk, d * 1.35 * kk); Pv.set(x + jx, y + dy + h * kk, z + jz); M.compose(Pv, Q, S); roofs.setMatrixAt(i, M);
    S.set(w * 1.02 * kk, h * 0.14 * kk, d * 0.55 * kk); Pv.set(x + jx, y + dy + h * 0.55 * kk, z + jz); M.compose(Pv, Q, S); wins.setMatrixAt(i, M);
  };
  list.forEach((_, i) => { set(i); walls.setColorAt(i, c.setHex(WT[i % WT.length])); roofs.setColorAt(i, c.setHex(RT[(i * 7) % RT.length])); });
  [walls, roofs, wins].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  const dirty = () => { walls.instanceMatrix.needsUpdate = roofs.instanceMatrix.needsUpdate = wins.instanceMatrix.needsUpdate = true; };
  return { walls, roofs, wins, set, dirty, n };
}

// Instanced trees: [x, y, z, scale, kind] kind 0 round, 1 cypress
export function trees(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x6e5236, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.2, 0).translate(0, 2.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5d7d3c, 0x6b8a45, 0x4f6e35, 0x75924d, 0x587a3a];
  list.forEach(([x, y, z, s, k], i) => {
    E.set(0, (i * 2.399) % 6.28, 0); Q.setFromEuler(E);
    if (k === 1) S.set(s * 0.55, s * 2.0, s * 0.55); else S.set(s * 1.1, s * (0.8 + (i % 4) * 0.08), s * 1.1);
    Pv.set(x, y - 0.2, z); M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(k === 1 ? 0x3f5a2e : TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
}

// rough rock chunk (tuff coloured)
const chunkGeo = new THREE.DodecahedronGeometry(1, 0);
export function chunk(parent, size, color = 0xcfa46c) {
  const m = new THREE.Mesh(chunkGeo, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95 }));
  m.scale.set(size * 1.2, size * 0.9, size); m.castShadow = true; parent.add(m); return m;
}

// dust puffs: add(t, pos, size)
export function dust(parent) {
  const geo = new THREE.IcosahedronGeometry(1, 1), puffs = [];
  const mk = () => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd9c7a4, transparent: true, opacity: 0.6, roughness: 1, depthWrite: false })); m.visible = false; parent.add(m); return m; };
  return {
    add(t, pos, size = 3) { for (let i = 0; i < 5; i++) { const n = puffs.length; puffs.push({ m: mk(), t: t + i * 0.05, p: pos.clone().add(new THREE.Vector3((hash(n, 1) - 0.5) * size, hash(n, 2) * size * 0.5, (hash(n, 3) - 0.5) * size)), size }); } },
    update(t, cuts = []) {
      puffs.forEach(o => {
        const d = t - o.t; o.m.visible = d >= 0 && d < 2.2 && !cuts.some(c => c > o.t + 0.05 && c <= t); if (!o.m.visible) return;
        const k = d / 2.2; o.m.scale.setScalar(o.size * (0.4 + 1.3 * Math.sqrt(k))); o.m.position.copy(o.p); o.m.position.y += d * 2.2; o.m.material.opacity = 0.65 * (1 - k);
      });
    },
  };
}

// Falling objects (deterministic, landing precomputed). add(obj, t0, p0, v0, spin)
export function faller(dustFx) {
  const list = [], G = -22;
  return {
    list,
    add(obj, t0, p0, v0 = [0, 0, 0], spin = [1, 0, 1], { hideAfter = 2.5, puff = 1, showBefore = false, ground = height } = {}) {
      let tl = 0; const p = new THREE.Vector3();
      for (let dt = 0; dt < 8; dt += 0.02) { p.set(p0[0] + v0[0] * dt, p0[1] + v0[1] * dt + 0.5 * G * dt * dt, p0[2] + v0[2] * dt); tl = dt; if (dt > 0.1 && p.y < ground(p.x, p.z) + 0.6) break; }
      const land = p.clone(); land.y = ground(land.x, land.z) + 0.6;
      const e = { obj, t0, p0, v0, spin, tl, land, hideAfter, showBefore, rot0: obj.rotation.clone() };
      list.push(e); if (dustFx && puff) dustFx.add(t0 + tl, land, 3 * puff * Math.max(1, obj.scale.x));
      return e;
    },
    update(t) {
      list.forEach(e => {
        const dt = t - e.t0;
        if (dt < 0) { e.obj.position.set(...e.p0); e.obj.rotation.copy(e.rot0); e.obj.visible = e.showBefore; return; }
        e.obj.visible = dt < e.tl + e.hideAfter;
        const d = Math.min(dt, e.tl);
        if (dt >= e.tl) e.obj.position.copy(e.land);
        else e.obj.position.set(e.p0[0] + e.v0[0] * d, e.p0[1] + e.v0[1] * d + 0.5 * G * d * d, e.p0[2] + e.v0[2] * d);
        e.obj.rotation.set(e.rot0.x + e.spin[0] * d, e.rot0.y + e.spin[1] * d, e.rot0.z + e.spin[2] * d);
      });
    },
  };
}

// scattered gravel / tufts: n small boxes in a disc of radius R around (x, z) on surface y(x, z)
export function scatter(parent, n, x0, z0, R, yf, cols, size = [0.5, 0.25], seed = 1) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed) * Math.PI * 2, r = Math.sqrt(hash(i, seed + 1)) * R, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, k = 0.5 + hash(i, seed + 2);
    E.set(0, a * 3, 0); Q.setFromEuler(E); S.set(size[0] * k, size[1] * (0.5 + hash(i, seed + 3)), size[0] * k * 0.8); Pv.set(x, yf(x, z), z);
    M.compose(Pv, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(cols[Math.floor(hash(i, seed + 4) * cols.length)]));
  }
  m.receiveShadow = true; parent.add(m); return m;
}

// canvas screen (radar monitor); draw(fn) redraws
export function screen(parent, w, h, px = 256) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  parent.add(m);
  return { mesh: m, draw(fn) { fn(c.getContext('2d'), c.width, c.height); tex.needsUpdate = true; } };
}

// Follow shots: fn(t, u) -> {pos, look}; plus camera shake: dir.shake = t => [dx, dy, dz]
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
    if (dir.shake) { const [dx, dy, dz] = dir.shake(t); dir.cam.position.x += dx; dir.cam.position.y += dy; dir.cam.position.z += dz; }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
