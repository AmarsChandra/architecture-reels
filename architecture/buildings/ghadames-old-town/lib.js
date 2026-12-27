// Ghadames old town helpers (copied from yazd-windcatchers/lib.js, plus mergeParts/palm). withFollow / liveLabel / bandGuard / particles / donkey adapted from
// pharos-alexandria/lib.js, arrow from the-interlace/lib.js, dust cloud from svalbard-seed-vault's snowfall.
import * as THREE from 'three';

// ---------- flat-shaded cached materials
const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ---------- merge boxes [{s:[w,h,d], p:[x,y,z] (centre), c:0xRRGGBB}] into one vertex-coloured geometry
export function mergeBoxes(list) {
  const pos = [], nor = [], col = [], C = new THREE.Color();
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed(); g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    C.set(b.c ?? 0xffffff); for (let i = 0; i < g.attributes.position.count; i++) col.push(C.r, C.g, C.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export function mergedMesh(parent, list, opts = {}) {
  const m = new THREE.Mesh(mergeBoxes(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true, ...opts }));
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- 3D arrow pointing +x (length ~ 7 m at s = 1)
export function arrow(kit, parent, color = 0xffffff, s = 1) {
  const g = new THREE.Group();
  const m = kit.mat(color, { unique: true, emissive: color, emissiveIntensity: 0.45 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 8), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = -1;
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.2, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = 2.6;
  g.add(shaft, head); g.scale.setScalar(s); g.userData.mat = m; parent.add(g); return g;
}

// ---------- polyline helpers
export const V = (...a) => new THREE.Vector3(...a);
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);
export function alongPath(pts, d, out = new THREE.Vector3(), tan = null) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = Math.min(Math.max(d, 0), total);
  for (let i = 0; i < seg.length; i++) {
    if (x <= seg[i] || i === seg.length - 1) { const k = Math.min(1, x / seg[i]); out.copy(pts[i]).lerp(pts[i + 1], k); if (tan) tan.copy(pts[i + 1]).sub(pts[i]).normalize(); return out; }
    x -= seg[i];
  }
  return out.copy(pts[pts.length - 1]);
}

// ---------- air/water flow: particles streaming along polylines, coloured by progress (colA -> colB at uSwitch)
// paths: [Vector3[]]; returns InstancedMesh with userData.update(t, k, colA, colB, uSwitch)
export function flow(kit, parent, paths, n, { speed = 6, size = 0.35, jitter = 0.6, seed = 1 } = {}) {
  const geo = new THREE.IcosahedronGeometry(size, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0x222222, flatShading: true });
  const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = false; im.frustumCulled = false; parent.add(im);
  im.setColorAt(0, new THREE.Color()); // allocate instanceColor
  let r = seed * 9973 + 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const P = []; for (let i = 0; i < n; i++) P.push({ p: i % paths.length, ph: rnd(), jx: rnd() - 0.5, jy: rnd() - 0.5, jz: rnd() - 0.5, sp: 0.75 + rnd() * 0.5, w: rnd() * 6 });
  const L = paths.map(pathLen), d = new THREE.Object3D(), c = new THREE.Color(), A = new THREE.Color(), B = new THREE.Color(), tmp = new THREE.Vector3();
  im.userData.update = (t, k = 1, colA = 0xff6a3d, colB = 0xff6a3d, uSwitch = 0.5) => {
    im.visible = k > 0.001; if (!im.visible) return;
    A.set(colA); B.set(colB);
    let m = 0; const lim = Math.floor(n * Math.min(1, k));
    for (let i = 0; i < lim; i++) {
      const q = P[i], len = L[q.p], u = ((q.ph + t * speed * q.sp / len) % 1 + 1) % 1;
      alongPath(paths[q.p], u * len, tmp);
      d.position.set(tmp.x + q.jx * jitter + Math.sin(t * 3 + q.w) * jitter * 0.3, tmp.y + q.jy * jitter, tmp.z + q.jz * jitter);
      const s = Math.min(1, u * 8, (1 - u) * 8); d.scale.setScalar(Math.max(0.05, s)); d.rotation.set(t * 2 + q.w, t + q.w, 0); d.updateMatrix();
      im.setMatrixAt(m, d.matrix); c.copy(A).lerp(B, Math.min(1, Math.max(0, (u - uSwitch) * 6 + 0.5))); im.setColorAt(m, c); m++;
    }
    im.count = m; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  };
  return im;
}

// arrows marching along a path (count arrows, evenly spaced, wrap)
export function arrowTrain(kit, parent, path, count, color, s = 0.6) {
  const arrows = []; for (let i = 0; i < count; i++) arrows.push(arrow(kit, parent, color, s));
  const len = pathLen(path), tmp = new THREE.Vector3(), tan = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  const g = { arrows, update(t, k, speed = 5, col = null) {
    arrows.forEach((a, i) => {
      a.visible = k > 0.001; if (!a.visible) return;
      const u = ((i / count + t * speed / len) % 1 + 1) % 1;
      alongPath(path, u * len, tmp, tan); a.position.copy(tmp); a.quaternion.setFromUnitVectors(X, tan);
      const e = Math.min(1, u * 6, (1 - u) * 6); a.scale.setScalar(Math.max(0.01, s * k * e));
      if (col != null) { a.userData.mat.color.set(col); a.userData.mat.emissive.set(col); }
    });
  } };
  return g;
}

// ---------- deterministic particle bursts (from pharos-alexandria)
export function particles(kit, parent, rngF, max = 900, color = 0xffffff, { gravity = -4.9, opacity = 1, geo = null } = {}) {
  const g = geo || new THREE.IcosahedronGeometry(0.35, 0);
  const mat = kit.mat(color, { unique: true, roughness: 0.7, transparent: opacity < 1, opacity }); mat.flatShading = true;
  const im = new THREE.InstancedMesh(g, mat, max); im.castShadow = false; im.count = 0; im.frustumCulled = false; parent.add(im);
  const bursts = [], d = new THREE.Object3D();
  im.userData.add = b => { const r = rngF(bursts.length * 31 + 7); b.parts = []; for (let i = 0; i < b.n; i++) b.parts.push({ dx: r() - 0.5, dy: r(), dz: r() - 0.5, s: 0.4 + r() * 0.9, dl: r() * (b.stagger ?? 0.25), sp: 0.6 + r() * 0.6 }); bursts.push(b); };
  im.userData.update = t => {
    let k = 0;
    for (const b of bursts) {
      const life = b.life ?? 1.6;
      if (t < b.t0 || t > b.t0 + life + (b.stagger ?? 0.25)) continue;
      for (const q of b.parts) {
        const dt = t - b.t0 - q.dl; if (dt < 0 || dt > life || k >= max) continue;
        const sp = b.speed * q.sp, sd = b.spread ?? 0.6;
        const vx = b.dir[0] * sp + q.dx * sd * sp, vy = b.dir[1] * sp + q.dy * sd * sp * 0.6, vz = b.dir[2] * sp + q.dz * sd * sp;
        const y = b.p[1] + vy * dt + 0.5 * gravity * dt * dt; if (y < (b.floor ?? -3)) continue;
        d.position.set(b.p[0] + vx * dt, y, b.p[2] + vz * dt);
        const s = (b.size ?? 1) * q.s * (b.grow ? (0.5 + 1.5 * dt / life) : (1 - 0.6 * dt / life)); d.scale.setScalar(Math.max(0.05, s)); d.rotation.set(dt * 3 + q.dx, dt * 2, 0); d.updateMatrix();
        im.setMatrixAt(k++, d.matrix);
      }
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.visible = k > 0;
  };
  return im;
}

// ---------- drifting dust around the camera (Points), wind along +x
export function dustCloud(scene, n = 1500, R = 40, size = 0.25, color = 0xe8c99a) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  let r = 11; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { seed[i * 4] = rnd(); seed[i * 4 + 1] = rnd(); seed[i * 4 + 2] = rnd(); seed[i * 4 + 3] = 0.6 + rnd() * 0.8; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.85, depthWrite: false }));
  m.frustumCulled = false; scene.add(m);
  const W = 2 * R, wrap = (v, c) => c - R + ((((v - (c - R)) % W) + W) % W);
  m.userData.update = (t, c, wind = 6) => {
    for (let i = 0; i < n; i++) {
      const sp = seed[i * 4 + 3];
      pos[i * 3] = wrap(seed[i * 4] * W + t * wind * sp + Math.sin(t * 1.3 + i) * 0.8, c.x);
      pos[i * 3 + 1] = Math.max(0.2, wrap(seed[i * 4 + 1] * W + Math.sin(t * 0.9 + i * 0.3) * 1.2, c.y));
      pos[i * 3 + 2] = wrap(seed[i * 4 + 2] * W + Math.cos(t * 1.1 + i) * 0.8 + t * wind * 0.25 * sp, c.z);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return m;
}

// ---------- pack donkey (local forward = +x). .walk(t)
export function donkey(kit, parent, seed = 1) {
  const g = new THREE.Group(); parent.add(g);
  const fur = fm(kit, 0x8c7b6b), dark = fm(kit, 0x4a3e34), cloth = fm(kit, [0xb8442e, 0x3f6fa8, 0xd9a23a][seed % 3]);
  kit.box(g, [1.7, 0.8, 0.7], 0, [0, 0.9, 0], { material: fur });
  const neck = kit.box(g, [0.45, 0.8, 0.4], 0, [0.85, 1.35, 0], { material: fur }); neck.rotation.z = -0.5;
  kit.box(g, [0.75, 0.4, 0.38], 0, [1.25, 1.85, 0], { material: fur });
  for (const s of [1, -1]) { const e = kit.box(g, [0.1, 0.45, 0.1], 0, [1.05, 2.1, 0.12 * s], { material: dark }); e.rotation.x = 0.3 * s; }
  const legs = [];
  for (const [x, z] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) { const p = new THREE.Group(); p.position.set(x, 0.95, z); g.add(p); kit.box(p, [0.16, 0.95, 0.16], 0, [0, -0.95, 0], { material: dark }); legs.push(p); }
  for (const s of [1, -1]) kit.box(g, [1.0, 0.6, 0.35], 0, [-0.05, 1.0, 0.5 * s], { material: cloth });
  const ph = seed * 1.7;
  g.userData.walk = t => { legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.45)); g.children[0].position.y = 0.9 + Math.abs(Math.sin(t * 7 + ph)) * 0.05; };
  return g;
}

// ---------- follow shots: fn(t,u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- keep a world-anchored sprite (bubble) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}


// ---------- merge arbitrary geometries [{g: BufferGeometry, m: Matrix4, c: color}] into one vertex-coloured mesh
export function mergeParts(parent, list, opts = {}) {
  const pos = [], nor = [], col = [], C = new THREE.Color();
  for (const b of list) {
    const g = (b.g.index ? b.g.toNonIndexed() : b.g.clone()); g.applyMatrix4(b.m);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    C.set(b.c ?? 0xffffff); for (let i = 0; i < g.attributes.position.count; i++) col.push(C.r, C.g, C.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(out, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, ...opts }));
  m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- date palm parts pushed into a mergeParts list (or returned as a group when list is null)
const _trunk = new THREE.CylinderGeometry(0.22, 0.34, 1, 6); _trunk.translate(0, 0.5, 0);
const _frond = new THREE.BoxGeometry(3.2, 0.06, 0.7); _frond.translate(1.6, 0, 0);
const _crown = new THREE.IcosahedronGeometry(0.5, 0);
export function palmParts(list, x, z, h, rot = 0, lean = 0, y = 0) {
  const M = new THREE.Matrix4(), base = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(rot)).multiply(new THREE.Matrix4().makeRotationZ(lean));
  list.push({ g: _trunk, m: base.clone().multiply(new THREE.Matrix4().makeScale(1, h, 1)), c: 0x8a6a4a });
  const top = base.clone().multiply(new THREE.Matrix4().makeTranslation(0, h, 0));
  list.push({ g: _crown, m: top, c: 0x5f7f3a });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, droop = -0.35 - (i % 3) * 0.18;
    M.copy(top).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationZ(droop));
    list.push({ g: _frond, m: M.clone(), c: i % 2 ? 0x5d9a3e : 0x6fae4a });
  }
}
// a single animated palm (group); .sway(t)
export function palm(parent, x, z, h, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const list = []; palmParts(list, 0, 0, h, seed * 1.3, 0);
  const m = mergeParts(g, list);
  g.userData.sway = t => { g.rotation.z = Math.sin(t * 1.3 + seed) * 0.03; g.rotation.x = Math.cos(t * 1.1 + seed * 2) * 0.025; };
  return g;
}
