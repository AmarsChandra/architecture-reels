// The Kelpies helpers: faceted horse-head generator, follow shots, HUD labels, props.
// 1 unit = 1 m. A head is built in its own frame: it faces +X, rises along +Y, width along Z.
import * as THREE from 'three';

// ---------------- generic helpers (follow shots, rods, merges, textures) ----------------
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

// Screen-space labels: placed in front of the camera each frame at a fixed height fraction of the frame.
// items: {spr, a, b, y (0 = top), x (-1..1, default 0), h (label height as a fraction of frame height)}
export function hud(dir, aspect) {
  const items = [], f = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3();
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), cam = dir.cam;
    cam.updateMatrixWorld();
    cam.getWorldDirection(f); r.setFromMatrixColumn(cam.matrixWorld, 0); u.setFromMatrixColumn(cam.matrixWorld, 1);
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / aspect, d = 10;
    for (const it of items) {
      const on = t >= it.a && t < it.b; it.spr.visible = on; if (!on) continue;
      const x0 = (t - it.a) / 0.45, k = x0 >= 1 ? 1 : Math.max(0.001, 1 + 2.70158 * Math.pow(x0 - 1, 3) + 1.70158 * Math.pow(x0 - 1, 2));
      const ny = 1 - 2 * it.y, nx = it.x || 0;
      it.spr.position.copy(cam.position).addScaledVector(f, d).addScaledVector(u, ny * d * tv).addScaledVector(r, nx * d * tv * aspect);
      const bs = it.spr.userData.hudBase, hh = it.h * 2 * d * tv;
      it.spr.scale.set(bs.x / bs.y * hh * k, hh * k, 1);
    }
    return i;
  };
  return (spr, a, b, y, h = 0.05, x = 0) => { spr.userData.hudBase = spr.scale.clone(); spr.visible = false; items.push({ spr, a, b, y, h, x }); return spr; };
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(m.scale.x, Math.max(len, 1e-3), m.scale.z);
}
export function mergeGeos(list) {
  const pos = [], nor = [];
  const nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const [geo0, mtx] of list) {
    const geo = geo0.index ? geo0.toNonIndexed() : geo0;
    const p = geo.attributes.position, n = geo.attributes.normal; nm.getNormalMatrix(mtx);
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
  const a = A.clone ? A.clone() : new THREE.Vector3(...A), b = B.clone ? B.clone() : new THREE.Vector3(...B), d = b.clone().sub(a), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(_up, d.normalize());
  return new THREE.Matrix4().compose(a, q, new THREE.Vector3(r, len, r));
}
export function mergedRods(rods, r, material) {
  const m = new THREE.Mesh(mergeGeos(rods.map(([A, B, rr]) => [_cyl, rodMatrix(A, B, rr ?? r)])), material);
  m.castShadow = true; return m;
}
const _box = new THREE.BoxGeometry(1, 1, 1);
export function mergedBoxes(list, material) {
  // list of [ [w,h,d], [x,y,z], rotY? ]
  const m = new THREE.Mesh(mergeGeos(list.map(([s, p, ry]) => [_box, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromAxisAngle(_up, ry || 0), new THREE.Vector3(...s))])), material);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function speckleTexture(base, dots, n = 260, seed = 3, rep = 4, size = [6, 20]) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let sd = seed; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < n; k++) {
    g.fillStyle = dots[k % dots.length]; const x = r() * 256, y = r() * 256, w = size[0] + r() * size[1], h = size[0] * 0.6 + r() * size[1] * 0.6;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + dx, y + dy, w / 2, h / 2, r() * 3, 0, Math.PI * 2); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t;
}
export function rippleTexture(rep = 60) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e4ecef'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 150; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,1)' : 'rgba(60,80,90,0.75)'; g.lineWidth = 3 + r() * 4; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  return t;
}

// ---------------- the horse head ----------------
const interp = (tbl, s) => { for (let i = 1; i < tbl.length; i++) if (s <= tbl[i][0]) { const [s0, v0] = tbl[i - 1], [s1, v1] = tbl[i]; const k = (s - s0) / (s1 - s0); return v0 + (v1 - v0) * (k * k * (3 - 2 * k)); } return tbl[tbl.length - 1][1]; };
export const SPECS = {
  // head up: neck rises, head thrown up and forward, muzzle to the sky (about 30 m to the top)
  up: { pts: [[0, 0], [0.6, 6], [1.6, 11.5], [3.0, 15.5], [5.0, 18.5], [7.6, 21.2], [10.2, 23.8], [12.4, 26.2]],
    a: [[0, 6.2], [0.3, 4.5], [0.48, 4.2], [0.6, 5.3], [0.78, 4.0], [0.92, 2.9], [1, 2.3]], b: [[0, 3.8], [0.3, 2.6], [0.5, 2.8], [0.62, 3.2], [0.85, 2.3], [1, 1.8]],
    jaw: 0.63, ear: 0.52, eye: 0.68, mane: 0.5 },
  // head down: neck arches over, muzzle tucked down towards the water
  down: { pts: [[0, 0], [1.0, 6], [2.8, 11], [5.2, 15], [8.0, 17.4], [10.4, 16.4], [11.8, 13.0], [12.6, 9.6]],
    a: [[0, 6.0], [0.3, 4.4], [0.6, 4.0], [0.73, 5.1], [0.88, 3.6], [1, 2.3]], b: [[0, 3.7], [0.3, 2.6], [0.62, 2.8], [0.74, 3.1], [0.9, 2.2], [1, 1.75]],
    jaw: 0.75, ear: 0.66, eye: 0.79, mane: 0.64 },
};

// Returns geometry pieces for one head. M sections, N facets around.
export function headModel(spec, { M = 30, N = 12, seed = 5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(spec.pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const Z = new THREE.Vector3(0, 0, 1);
  const ring = s => {
    const c = curve.getPointAt(s), t = curve.getTangentAt(s), n = new THREE.Vector3(-t.y, t.x, 0).normalize();
    return { c, t, n, a: interp(spec.a, s), b: interp(spec.b, s) };
  };
  const jaw = s => 1 + 0.45 * Math.exp(-((s - spec.jaw) ** 2) / 0.005);
  const P = (s, th, k = 1) => {
    const R = ring(s), cs = Math.cos(th), sn = Math.sin(th);
    const aa = R.a * (cs < 0 ? jaw(s) : 1);
    return R.c.clone().addScaledVector(R.n, aa * cs * k).addScaledVector(Z, R.b * sn * k);
  };
  let sd = seed; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  // skin: one quad (two triangles) per plate, ring by ring from the ground up
  const pos = [], col = [], plates = [];
  const S = i => i / (M - 1), TH = j => (j / N) * Math.PI * 2 + (j % 2 ? 0.08 : 0);
  const cBase = new THREE.Color(0xc9d0d6);
  for (let i = 0; i < M - 1; i++) for (let j = 0; j < N; j++) {
    const s0 = S(i), s1 = S(i + 1), shift = (i % 2) * 0.5;
    const a0 = TH(j) + shift * (Math.PI * 2 / N) * 0.35, a1 = TH(j + 1) + shift * (Math.PI * 2 / N) * 0.35;
    const p00 = P(s0, a0), p01 = P(s0, a1), p10 = P(s1, a0), p11 = P(s1, a1);
    pos.push(...p00.toArray(), ...p11.toArray(), ...p10.toArray(), ...p00.toArray(), ...p01.toArray(), ...p11.toArray());
    const k1 = 0.8 + rnd() * 0.28, k2 = k1 * (0.94 + rnd() * 0.08);
    const c1 = cBase.clone().multiplyScalar(k1), c2 = cBase.clone().multiplyScalar(k2);
    for (let v = 0; v < 3; v++) col.push(c1.r, c1.g, c1.b); for (let v = 0; v < 3; v++) col.push(c2.r, c2.g, c2.b);
    const ctr = p00.clone().add(p01).add(p10).add(p11).multiplyScalar(0.25), nrm = new THREE.Vector3().crossVectors(p01.clone().sub(p00), p10.clone().sub(p00)).normalize();
    plates.push({ ctr, nrm, ring: i });
  }
  // muzzle cap
  { const e = ring(1), tip = e.c.clone().addScaledVector(e.t, 0.6);
    for (let j = 0; j < N; j++) { const a0 = TH(j) + ((M - 2) % 2) * 0.5 * (Math.PI * 2 / N) * 0.35, a1 = TH(j + 1) + ((M - 2) % 2) * 0.5 * (Math.PI * 2 / N) * 0.35;
      pos.push(...P(1, a0).toArray(), ...P(1, a1).toArray(), ...tip.toArray()); const k = 0.75 + rnd() * 0.2; for (let v = 0; v < 3; v++) col.push(cBase.r * k, cBase.g * k, cBase.b * k); } }
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  skin.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  skin.computeVertexNormals();
  const trisPerRing = 2 * N, totalTris = pos.length / 9;
  // frame: inner rings + longitudinals + diagonals, bucketed by height band
  const NB = 5, buckets = Array.from({ length: NB }, () => []);
  const FK = 0.78, step = 2, nf = 6;
  const fth = j => (j / nf) * Math.PI * 2;
  for (let i = 0; i < M; i += step) {
    const s = S(i), b = Math.min(NB - 1, Math.floor(s * NB));
    for (let j = 0; j < nf; j++) {
      buckets[b].push([P(s, fth(j), FK), P(s, fth(j + 1), FK), 0.16]);
      if (i + step < M) {
        const s2 = S(i + step);
        buckets[b].push([P(s, fth(j), FK), P(s2, fth(j), FK), 0.22]);
        buckets[b].push([P(s, fth(j), FK), P(s2, fth(j + 1), FK), 0.11]);
      }
    }
    if (i + step < M) buckets[b].push([ring(s).c, ring(S(i + step)).c, 0.34]);
  }
  // mane fins along the back of the neck (+n side)
  const fins = [];
  for (let s = 0.07; s < spec.mane; s += 0.021) {
    const R = ring(s), len = 1.3 + ((Math.round(s * 1000) * 7) % 5) * 0.18;
    const ctr = R.c.clone().addScaledVector(R.n, R.a + len * 0.4);
    const m = new THREE.Matrix4().makeBasis(R.t, R.n, Z); m.setPosition(ctr);
    m.multiply(new THREE.Matrix4().makeScale(1.0, len, 0.16));
    fins.push({ m, s, ctr, R, len });
  }
  // ears, eyes, nostrils
  const ears = [-1, 1].map(sg => { const R = ring(spec.ear), base = R.c.clone().addScaledVector(R.n, R.a * 0.9).addScaledVector(Z, sg * R.b * 0.5); const dir = R.n.clone().multiplyScalar(0.9).addScaledVector(R.t, 0.35).addScaledVector(Z, sg * 0.15).normalize(); return { base, dir }; });
  const eyes = [-1, 1].map(sg => P(spec.eye, sg * 1.2, 1.0));
  const nostrils = [-1, 1].map(sg => P(0.985, sg * 2.4, 1.0));
  return { curve, ring, P, skin, trisPerRing, totalTris, buckets, fins, ears, eyes, nostrils, plates, M, N };
}

// Build the three.js objects for a head. Materials passed in so scenes can animate them.
export function buildHead(kit, parent, model, { skinMat, frameMat, finMat }) {
  const g = new THREE.Group(); parent.add(g);
  const skin = new THREE.Mesh(model.skin, skinMat); skin.castShadow = true; skin.receiveShadow = true; g.add(skin);
  const frames = model.buckets.map(list => { const m = mergedRods(list, 0.15, frameMat); g.add(m); return m; });
  const finGeo = mergeGeos(model.fins.map(f => [_box, f.m]));
  const fins = new THREE.Mesh(finGeo, finMat); fins.castShadow = true; g.add(fins);
  const extras = new THREE.Group(); g.add(extras);
  for (const e of model.ears) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.2, 4), finMat); c.position.copy(e.base).addScaledVector(e.dir, 1.4); c.quaternion.setFromUnitVectors(_up, e.dir); c.castShadow = true; extras.add(c); }
  const dark = kit.mat(0x2a3038, { roughness: 0.5 });
  for (const p of model.eyes) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 4), dark); m.position.copy(p); m.scale.set(1.2, 0.7, 0.6); extras.add(m); }
  for (const p of model.nostrils) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 4), dark); m.position.copy(p); extras.add(m); }
  return { g, skin, frames, fins, extras };
}

// ---------------- props ----------------
export function narrowboat(kit, parent, hull = 0x2f5a3a, cabin = 0xe9dcc0) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [15, 1.0, 2.1], hull, [0, -0.6, 0]);
  kit.box(g, [15.05, 0.18, 2.14], 0xb8432f, [0, 0.3, 0]);
  kit.box(g, [9.5, 1.1, 1.75], cabin, [-0.8, 0.4, 0]);
  kit.box(g, [9.7, 0.12, 1.9], hull, [-0.8, 1.5, 0]);
  for (let x = -4.6; x < 3.6; x += 1.6) for (const z of [-0.89, 0.89]) kit.box(g, [0.7, 0.45, 0.04], 0x3c5a6e, [x, 0.85, z]);
  kit.box(g, [1.2, 0.7, 1.3], 0x8a5a3a, [-6.6, 0.4, 0]);
  kit.box(g, [0.5, 0.8, 0.5], 0x333333, [2.6, 1.5, 0]);
  for (let k = 0; k < 4; k++) kit.box(g, [0.5, 0.4, 0.5], [0xe86a5c, 0xf2c14e, 0x6cc3a0, 0x9b7fd1][k], [-3 + k * 1.3, 1.56, 0]);
  kit.person(g, [-6.9, 0.35, 0], 0.9);
  return g;
}
export function truck(kit, parent, color = 0x4f8fd6) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 2.6, 2.4], color, [5.4, 0.6, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [6.62, 1.9, 0]);
  kit.box(g, [10, 0.4, 2.4], 0x3a3f47, [-0.6, 0.8, 0]);
  for (const x of [5.2, 1.5, -2.5, -4.5]) for (const z of [-1.15, 1.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); }
  return g;
}
// low-poly heavy horse walking along +X; returns {g, legs, set(t)}
export function heavyHorse(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const C = 0x6b4a2f, D = 0x3d2a1b, W = 0xf1ece2;
  kit.box(g, [2.5, 1.15, 0.95], C, [0, 1.35, 0]);
  const neck = kit.box(g, [0.75, 1.3, 0.6], C, [1.35, 2.05, 0]); neck.rotation.z = -0.55;
  const head = kit.box(g, [1.0, 0.5, 0.48], C, [1.95, 2.45, 0]); head.rotation.z = -0.5;
  kit.box(g, [0.95, 0.2, 0.2], D, [1.2, 2.55, 0]);
  kit.box(g, [0.25, 0.9, 0.2], D, [-1.32, 1.3, 0]);
  kit.box(g, [0.3, 0.5, 1.02], 0x2b2b2b, [0.7, 1.75, 0]);
  const legs = [];
  for (const [x, z, ph] of [[0.95, 0.3, 0], [0.95, -0.3, Math.PI], [-0.95, 0.3, Math.PI], [-0.95, -0.3, 0]]) {
    const piv = new THREE.Group(); piv.position.set(x, 1.45, z); g.add(piv);
    kit.box(piv, [0.28, 1.25, 0.28], C, [0, -1.25, 0]);
    kit.box(piv, [0.36, 0.26, 0.36], W, [0, -1.45, 0]);
    piv.userData.ph = ph; legs.push(piv);
  }
  return { g, set: t => legs.forEach(l => (l.rotation.z = 0.45 * Math.sin(t * 6 + l.userData.ph))) };
}
