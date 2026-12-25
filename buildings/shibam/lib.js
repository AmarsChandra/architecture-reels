// Shibam helpers. fm / particles / donkey-style animal rig / withFollow / bandGuard adapted from
// yazd-windcatchers/lib.js (itself adapted from pharos-alexandria). Geometry merger generalised to any geometry.
import * as THREE from 'three';

// ---------- flat-shaded cached materials
const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ---------- merge geometries [{g: BufferGeometry (already transformed), c: color}] into one vertex-coloured geometry
export function mergeGeos(list) {
  const pos = [], nor = [], col = [], C = new THREE.Color();
  for (const it of list) {
    const g = it.g.index ? it.g.toNonIndexed() : it.g;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    C.set(it.c ?? 0xffffff); for (let i = 0; i < g.attributes.position.count; i++) col.push(C.r, C.g, C.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export const vcMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
export function boxG(w, h, d, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; }
// square frustum (half-widths at bottom / top), base at y0
export function frustumG(hb, ht, h, x, y0, z) { const g = new THREE.CylinderGeometry(ht * Math.SQRT2, hb * Math.SQRT2, h, 4, 1); g.rotateY(Math.PI / 4); g.translate(x, y0 + h / 2, z); return g; }

// ---------- a Shibam-style tower house as one merged mesh (base at y = 0, local origin at centre)
// hw0: base half-width, n: storeys, sh: storey height
export function towerGeo(hw0, n, sh, rnd, mud, lime) {
  const H = n * sh, hwT = hw0 * 0.83, hwAt = y => hw0 + (hwT - hw0) * (y / H);
  const L = [], split = Math.max(2, Math.round(n * 0.55)) * sh;
  L.push({ g: frustumG(hw0, hwAt(split), split, 0, 0, 0), c: mud });
  L.push({ g: frustumG(hwAt(split), hwT, H - split, 0, split, 0), c: lime });
  L.push({ g: boxG(2 * hwT + 0.1, 1.3, 2 * hwT + 0.1, 0, H + 0.65, 0), c: lime });                  // parapet
  for (let k = 0; k < 4; k++) L.push({ g: boxG(0.7, 0.5, 0.7, (k % 2 ? 1 : -1) * (hwT - 0.3), H + 1.5, (k > 1 ? 1 : -1) * (hwT - 0.3)), c: lime }); // corner horns
  const winC = 0x3a2a1e, frameC = 0xf6f2ea;
  for (let s = 1; s <= n; s++) {
    const y = s * sh; if (s < n) L.push({ g: boxG(2 * hwAt(y) + 0.14, 0.16, 2 * hwAt(y) + 0.14, 0, y, 0), c: y < split ? 0x8a6040 : 0xd8d0c0 });  // storey band
    const yw = (s - 1) * sh + sh * 0.5, hw = hwAt(yw) + 0.04;
    if (s === 1) { for (let f = 0; f < 4; f++) if (rnd() < 0.5) { const a = f * Math.PI / 2; L.push({ g: boxG(0.35, 0.35, 0.1, Math.sin(a) * hw + Math.cos(a) * (rnd() - 0.5) * hw, yw + 0.6, Math.cos(a) * hw - Math.sin(a) * (rnd() - 0.5) * hw, a), c: winC }); } continue; }
    for (let f = 0; f < 4; f++) {
      const a = f * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a);
      const nw = hw > 4.5 ? 3 : 2;
      for (let w = 0; w < nw; w++) {
        if (rnd() < 0.12) continue;
        const o = (w - (nw - 1) / 2) * hw * 0.55;
        const big = yw > split;
        if (big) L.push({ g: boxG(1.05, 1.45, 0.08, nx * hw + tx * o, yw, nz * hw + tz * o, a), c: frameC });
        L.push({ g: boxG(0.75, 1.15, 0.12, nx * (hw + 0.02) + tx * o, yw, nz * (hw + 0.02) + tz * o, a), c: winC });
      }
    }
  }
  return mergeGeos(L);
}

// ---------- date palm (merged geometry list, base at x,z)
export function palmGeos(x, z, s, rnd) {
  const L = [], h = (7 + rnd() * 5) * s, lean = (rnd() - 0.5) * 0.25;
  const tr = new THREE.CylinderGeometry(0.22 * s, 0.34 * s, h, 6); tr.translate(0, h / 2, 0); tr.rotateZ(lean); tr.translate(x, 0, z); L.push({ g: tr, c: 0x7a5a3c });
  const top = new THREE.Vector3(-Math.sin(lean) * h, Math.cos(lean) * h, 0);
  const nf = 8;
  for (let k = 0; k < nf; k++) {
    const a = k / nf * Math.PI * 2 + rnd();
    const f = new THREE.BoxGeometry(3.4 * s, 0.08, 0.7 * s); f.translate(1.7 * s, 0, 0); f.rotateZ(-0.45 - rnd() * 0.3); f.rotateY(a);
    f.translate(x + top.x, top.y, z + top.z); L.push({ g: f, c: [0x5f8f45, 0x6e9e4f, 0x55803d][k % 3] });
  }
  return L;
}

// ---------- deterministic particle bursts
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

// ---------- four-legged animal rig (local forward = +x). kind: 'camel' | 'goat'. .walk(t, speed)
export function animal(kit, parent, kind, seed = 1) {
  const g = new THREE.Group(); parent.add(g);
  const camel = kind === 'camel';
  const fur = fm(kit, camel ? 0xc79a62 : [0x3b3030, 0xe8e0d0, 0x8a6a4a][seed % 3]), dark = fm(kit, camel ? 0x8a6640 : 0x2a2222);
  const S = camel ? 1 : 0.45, legH = camel ? 1.5 : 0.9;
  const body = kit.box(g, [1.9 * S, 0.8 * S, 0.75 * S], 0, [0, legH * S + 0.0, 0], { material: fur });
  if (camel) kit.box(g, [0.9, 0.55, 0.65], 0, [-0.05, legH + 0.75, 0], { material: fur });          // hump
  const neck = kit.box(g, [0.35 * S, 1.0 * S, 0.32 * S], 0, [0.95 * S, (legH + 0.5) * S, 0], { material: fur }); neck.rotation.z = camel ? -0.7 : -0.3;
  kit.box(g, [0.6 * S, 0.32 * S, 0.3 * S], 0, [(camel ? 1.45 : 1.2) * S, (legH + 1.25) * S, 0], { material: fur });
  const legs = [];
  for (const [x, z] of [[0.7, 0.25], [0.7, -0.25], [-0.7, 0.25], [-0.7, -0.25]]) { const p = new THREE.Group(); p.position.set(x * S, legH * S, z * S); g.add(p); kit.box(p, [0.16 * S, legH * S, 0.16 * S], 0, [0, -legH * S, 0], { material: dark }); legs.push(p); }
  let rider = null;
  if (camel) { kit.box(g, [0.8, 0.12, 0.9], 0, [-0.1, legH + 1.0, 0], { material: fm(kit, [0xb8442e, 0x3f6fa8, 0xd9a23a][seed % 3]) }); rider = kit.person(g, [-0.1, legH + 1.05, 0], 0.9); }
  const ph = seed * 1.7;
  g.userData.walk = (t, sp = 7) => { legs.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.5)); body.position.y = legH * S + Math.abs(Math.sin(t * sp + ph)) * 0.08; if (rider) rider.position.y = legH + 1.05 + Math.abs(Math.sin(t * sp + ph)) * 0.15; };
  return g;
}

// ---------- screen-anchored overlay: label sprite parented to the camera at NDC (x, y) with height hN (NDC units)
export function hud(kit, camera, text, ndcY, hN, opts = {}, ndcX = 0, fov = 50, dist = 10) {
  const half = dist * Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const s = kit.label(camera, text, [ndcX * half, ndcY * half, -dist], hN * half, { depthTest: false, ...opts });
  s.userData.baseScale = s.scale.clone(); s.visible = false; return s;
}

// ---------- keep a world-anchored sprite (bubble) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  cam.updateMatrixWorld();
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
