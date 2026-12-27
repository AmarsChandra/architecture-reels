// Kampung Admiralty helpers. withFollow / mergeBoxes / instBoxes / trees / rayCam copied from pinnacle-duxton/lib.js,
// particleCloud / puffs from skara-brae/lib.js; the folk figure is adapted from skara-brae (modern clothes, walking stick).
import * as THREE from 'three';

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

export function mergeBoxes(list) {
  const pos = [], nor = [];
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed(); g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

const unit = new THREE.BoxGeometry(1, 1, 1);
export function instBoxes(parent, kit, list, opts = {}) {
  const m = new THREE.InstancedMesh(opts.geo || unit, kit.mat(0xffffff, { unique: true, roughness: opts.roughness ?? 0.88 }), Math.max(1, list.length));
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => {
    o.position.set(...b.p); o.rotation.set(0, b.ry || 0, 0); o.scale.set(...b.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(b.c ?? 0xffffff));
  });
  m.count = list.length;
  m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}

export function trees(parent, kit, list, color = 0x6faa55) {
  const tg = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tg.translate(0, 0.8, 0);
  const cg = new THREE.IcosahedronGeometry(1.3, 0); cg.translate(0, 2.4, 0);
  const tr = new THREE.InstancedMesh(tg, kit.mat(0x8a6a4a), Math.max(1, list.length)), cr = new THREE.InstancedMesh(cg, kit.mat(color), Math.max(1, list.length));
  const o = new THREE.Object3D();
  list.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.set(0, i * 1.7, 0); o.scale.setScalar(s); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); cr.setMatrixAt(i, o.matrix); });
  tr.count = cr.count = list.length;
  for (const q of [tr, cr]) { q.castShadow = true; q.receiveShadow = true; parent.add(q); }
  return { tr, cr };
}

// Camera that keeps world point `target` at NDC (nx, ny), looking along yaw/pitch, `dist` away.
export function rayCam(target, yaw, pitch, nx, ny, dist, fov = 50) {
  const f = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const u = new THREE.Vector3().crossVectors(r, f);
  const k = Math.tan(fov * Math.PI / 360);
  const d = f.clone().addScaledVector(r, nx * k).addScaledVector(u, ny * k).normalize();
  const T = new THREE.Vector3(...target), pos = T.clone().addScaledVector(d, -dist);
  return { pos: pos.toArray(), look: pos.clone().addScaledVector(f, 10).toArray() };
}

// particles wrapped into a box around a moving centre (rain, confetti). userData.update(t, centre, size, scale, vel)
export function particleCloud(parent, n, colors, seed = 3, geo = new THREE.BoxGeometry(1, 1, 1), opts = {}) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: !!opts.opacity, opacity: opts.opacity ?? 1 }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.5 + R() });
  const cs = colors.map(c => new THREE.Color(c));
  P.forEach((p, i) => m.setColorAt(i, cs[i % cs.length])); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 14, scale = 1, vel = [0.6, -1.2, 0], wob = 0.4, spin = true) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + Math.sin(t * p.sp + i) * wob + t * vel[0] * (0.6 + p.sp), wy = p.b * 61 + t * vel[1] * (0.6 + p.sp * 0.6), wz = p.c * 89 + Math.cos(t * p.sp * 0.7 + i) * wob + t * vel[2];
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      if (spin) o.rotation.set(t * p.sp, t * 0.7, 0); else o.rotation.set(0, 0, 0);
      o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// instanced puffs/droplets. update(t, fn) where fn(i, t) -> null | [x,y,z,scale]
export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), emissive = 0x000000, ei = 0, opacity = 1 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, emissive, emissiveIntensity: ei, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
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

// Person facing +X with swinging limbs. opts: shirt, pants, skin, hair, stick (walking stick), scale.
export function folk(kit, parent, { shirt = 0x4f8fd6, pants = 0x3a3f47, skin = 0xd9a27a, hair = 0x2a2420, stick = false, scale = 1, seed = 0 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.8, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.76, 0.17], pants, [0, -0.78, 0]); kit.box(piv, [0.26, 0.1, 0.18], 0x2b2b2b, [0.04, -0.8, 0]); legs.push(piv); }
  kit.box(body, [0.4, 0.62, 0.5], shirt, [0, 0.78, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.6, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), kit.mat(hair)); hairM.position.set(-0.03, 0.02, 0); hairM.rotation.z = 0.4; headG.add(hairM);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.155, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.36, 0.3 * s); body.add(piv); kit.box(piv, [0.14, 0.58, 0.14], shirt, [0, -0.58, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  let stk = null;
  if (stick) { stk = kit.rod(arms[0], [0.05, -0.62, 0], [0.25, -1.36, 0.05], 0.03, 0x6b4a2e); }
  g.userData = { body, arms, legs, head: headG, stick: stk };
  g.userData.walk = (t, on = true, sp = 7, amp = 0.5) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => { l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * amp; });
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * amp * 0.9; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; body.rotation.z = stick ? -0.12 : 0;
  };
  g.userData.sit = (h = 0) => { legs.forEach(l => (l.rotation.z = Math.PI / 2)); body.position.y = -0.36 + h; body.rotation.z = 0; };
  g.scale.setScalar(scale);
  return g;
}
