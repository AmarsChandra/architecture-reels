// Mongolian ger helpers: instanced boxes, follow shots + camera-locked HUD, particles/puffs (adapted from the
// house helpers), plus steppe animals (horse, sheep, camel), herders and the scissor-lattice (khana) maths.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays, particles around the camera).
export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame (+oy = up)
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// look target so that `target` lands at NDC (ox, oy) when seen from `pos` (fov 50)
const tmpCam = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
export function aimAt(pos, target, ox, oy) {
  const T = new THREE.Vector3(...target), L = T.clone();
  for (let it = 0; it < 6; it++) {
    tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.updateProjectionMatrix();
    const p = T.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(25));
    const rgt = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 1);
    L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
  }
  return [L.x, L.y, L.z];
}

// particles wrapped into a box around a moving centre (snow). userData.update(t, centre, size, scale, vel)
export function particleCloud(parent, n, colors, seed = 3, geo = new THREE.BoxGeometry(1, 1, 1)) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.5 + R() });
  const cs = colors.map(c => new THREE.Color(c));
  P.forEach((p, i) => m.setColorAt(i, cs[i % cs.length])); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 14, scale = 1, vel = [0.6, -1.2, 0], wob = 0.4) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + Math.sin(t * p.sp + i) * wob + t * vel[0] * (0.6 + p.sp), wy = p.b * 61 + t * vel[1] * (0.6 + p.sp * 0.6), wz = p.c * 89 + Math.cos(t * p.sp * 0.7 + i) * wob + t * vel[2];
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      o.rotation.set(t * p.sp, t * 0.7, 0); o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// smoke puffs that travel along paths. update(t, fn) where fn(i, t) -> null | [x,y,z,scale]
export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), emissive = 0x000000, ei = 0 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, emissive, emissiveIntensity: ei });
  const m = new THREE.InstancedMesh(geo, mt, n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
  const o = new THREE.Object3D();
  m.userData.update = (t, fn) => {
    let k = 0;
    for (let i = 0; i < n; i++) {
      const r = fn(i, t); if (!r) continue;
      o.position.set(r[0], r[1], r[2]); o.rotation.set(i * 1.7 + t * 0.6, i * 0.9 + t * 0.4, 0); o.scale.setScalar(Math.max(0.001, r[3])); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
  };
  m.userData.mat = mt;
  return m;
}


// ---------- steppe animals + people (all face +X) ----------
function legPivot(kit, parent, x, y, z, len, w, color) {
  const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p);
  kit.box(p, [w, len, w], color, [0, -len, 0]); return p;
}
// small steppe horse. userData.run(t, k) k: 0 stand .. 1 gallop
export function horse(kit, parent, color = 0x7a4b2a, mane = 0x2a1a10, rider = null) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  kit.box(body, [1.5, 0.6, 0.5], color, [0, 0.82, 0]);
  const neck = new THREE.Group(); neck.position.set(0.62, 1.25, 0); body.add(neck);
  const nk = kit.box(neck, [0.32, 0.75, 0.3], color, [0.12, -0.05, 0]); nk.rotation.z = -0.55;
  kit.box(neck, [0.62, 0.28, 0.26], color, [0.48, 0.18, 0]);
  kit.box(neck, [0.08, 0.6, 0.1], mane, [-0.02, 0.05, 0]).rotation.z = -0.55;
  const tail = new THREE.Group(); tail.position.set(-0.76, 1.05, 0); body.add(tail);
  kit.box(tail, [0.12, 0.6, 0.12], mane, [0, -0.6, 0]);
  const legs = [[0.55, 0.15], [0.55, -0.15], [-0.55, 0.15], [-0.55, -0.15]].map(([x, z]) => legPivot(kit, body, x, 0.62, z, 0.62, 0.13, color));
  if (rider) {
    const r = herder(kit, body, rider.robe, rider.hat); r.position.set(-0.05, 0.62, 0); r.userData.ride();
  }
  g.userData.run = (t, k = 1, ph = 0) => {
    const w = t * 13 + ph;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(w + (i < 2 ? 0 : Math.PI * 0.8) + (i % 2) * 0.5) * 0.75));
    body.position.y = k * Math.abs(Math.sin(w)) * 0.14; body.rotation.z = k * Math.sin(w) * 0.06;
    neck.rotation.z = k * Math.sin(w + 1) * 0.18; tail.rotation.z = 0.5 * k + Math.sin(w * 0.5) * 0.15;
  };
  g.userData.walk = (t, ph = 0) => {
    const w = t * 5 + ph;
    legs.forEach((l, i) => (l.rotation.z = Math.sin(w + [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][i]) * 0.35));
    body.position.y = Math.abs(Math.sin(w)) * 0.03; neck.rotation.z = Math.sin(w) * 0.06; tail.rotation.z = Math.sin(w * 0.7) * 0.1;
  };
  return g;
}
export function sheep(kit, parent, wool = 0xf1ece0) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), kit.mat(wool)); b.scale.set(1.35, 0.95, 1); b.position.y = 0.62; b.castShadow = true; body.add(b);
  kit.box(body, [0.3, 0.26, 0.22], 0x2b2522, [0.55, 0.62, 0]);
  const legs = [[0.25, 0.14], [0.25, -0.14], [-0.25, 0.14], [-0.25, -0.14]].map(([x, z]) => legPivot(kit, body, x, 0.38, z, 0.38, 0.08, 0x2b2522));
  g.userData.run = (t, k = 1, ph = 0) => { const w = t * 15 + ph; legs.forEach((l, i) => (l.rotation.z = k * Math.sin(w + (i % 2) * Math.PI + (i < 2 ? 0 : 1.2)) * 0.6)); body.position.y = k * Math.abs(Math.sin(w)) * 0.08; };
  return g;
}
// bactrian camel. userData.walk(t), userData.load (group on its back)
export function camel(kit, parent, color = 0xb98a55) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  kit.box(body, [1.7, 0.7, 0.7], color, [0, 1.25, 0]);
  for (const x of [-0.45, 0.4]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), kit.mat(color)); h.scale.set(1, 1.2, 0.9); h.position.set(x, 2.05, 0); h.castShadow = true; body.add(h); }
  const neck = new THREE.Group(); neck.position.set(0.8, 1.6, 0); body.add(neck);
  kit.box(neck, [0.28, 0.9, 0.28], color, [0.25, -0.35, 0]).rotation.z = -0.7;
  kit.box(neck, [0.26, 0.8, 0.26], color, [0.62, 0.0, 0]).rotation.z = 0.15;
  kit.box(neck, [0.5, 0.26, 0.24], color, [0.82, 0.38, 0]);
  const legs = [[0.6, 0.2], [0.6, -0.2], [-0.6, 0.2], [-0.6, -0.2]].map(([x, z]) => legPivot(kit, body, x, 1.0, z, 1.0, 0.16, color));
  const load = new THREE.Group(); load.position.set(0, 1.62, 0); body.add(load);
  g.userData.load = load;
  g.userData.walk = (t, ph = 0, k = 1) => { const w = t * 4.2 + ph; legs.forEach((l, i) => (l.rotation.z = k * Math.sin(w + (i % 2) * Math.PI + (i < 2 ? 0 : 0.6)) * 0.35)); body.position.y = k * Math.abs(Math.sin(w)) * 0.04; neck.rotation.z = k * Math.sin(w) * 0.08; };
  return g;
}
// herder in a long robe (deel) with sash and pointed hat. userData: arms, walk(t,on), ride()
export function herder(kit, parent, robe = 0x2f5d8a, hat = 0xc0392b) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const p = legPivot(kit, body, 0, 0.6, 0.1 * s, 0.6, 0.14, 0x3a2a22); legs.push(p); }
  const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 0.95, 10), kit.mat(robe)); rb.position.y = 0.95; rb.castShadow = true; body.add(rb);
  kit.box(body, [0.44, 0.09, 0.44], 0xf2b632, [0, 1.12, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), kit.mat(0xc98d5e)); head.position.y = 1.58; head.castShadow = true; body.add(head);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 12), kit.mat(0x5a3a22)); hb.position.y = 1.68; body.add(hb);
  const hc = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 10), kit.mat(hat)); hc.position.y = 1.84; body.add(hc);
  const arms = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(0, 1.38, 0.24 * s); body.add(p); kit.box(p, [0.12, 0.5, 0.12], robe, [0, -0.5, 0]); arms.push(p); }
  g.userData = { body, arms, legs, head };
  g.userData.walk = (t, on = true, ph = 0) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + ph + i * Math.PI) * 0.5));
    arms.forEach((a, i) => (a.rotation.z = k * Math.sin(t * 7 + ph + i * Math.PI + Math.PI) * 0.4));
    body.position.y = k * Math.abs(Math.sin(t * 7 + ph)) * 0.04;
  };
  g.userData.ride = () => { legs.forEach((l, i) => { l.rotation.x = (i ? -1 : 1) * 0.7; }); body.position.y = -0.35; };
  return g;
}

// ---------- scissor lattice (khana) ----------
// n laths per direction, lath length L, k = crossings spacing divisor. theta = lath angle from vertical.
// Returns 2D segments [u0, v0, u1, v1] (u along the wall, v up) plus the width and height.
export function latticeSegs(theta, n, L, k = 4) {
  const w = L * Math.sin(theta), h = L * Math.cos(theta), s = w / k, out = [];
  for (let i = 0; i < n; i++) { out.push([i * s, 0, i * s + w, h, 1, i]); out.push([i * s + w, 0, i * s, h, -1, i]); }
  return { segs: out, width: (n - 1) * s + w, height: h, s, w };
}
// write one rod (unit box, length along local Y) into an instanced mesh between two points
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), _o = new THREE.Object3D();
export function setRod(mesh, idx, a, b, thick) {
  _A.set(...a); _B.set(...b); const len = _A.distanceTo(_B) || 1e-3;
  _o.position.copy(_A).add(_B).multiplyScalar(0.5);
  _o.quaternion.setFromUnitVectors(_Y, _B.clone().sub(_A).normalize());
  _o.scale.set(thick, len, thick); _o.updateMatrix(); mesh.setMatrixAt(idx, _o.matrix);
}
export function rodMesh(parent, n, material, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, n);
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}
