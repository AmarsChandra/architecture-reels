// Matmata pit-house helpers: instancing, follow shots + camera-locked HUD overlays, live text sprite,
// desert props (palm, goat, donkey, robed person, digger, cat, scrub), thermometer, dust motes.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], ry?}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry || 0, o.r || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced arbitrary geometry: list of {p, s:[sx,sy,sz], ry}
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays locked to the camera).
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
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}
// screen position (NDC, -1..1, +y up) of a world point
export function toNDC(cam, p) { _p.copy(p).project(cam); return [_p.x, _p.y]; }

// text sprite whose text can change per frame
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- props ----------
// date palm (~8-10 m); userData.sway(t)
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const trunkM = kit.mat(0x8a6a48), frondM = kit.mat(0x5d8f3c), frond2 = kit.mat(0x4c7c32);
  const lean = 0.06 + 0.06 * Math.sin(seed * 3.1), dir = seed * 2.4;
  for (let k = 0; k < 3; k++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.26 - k * 0.03, 0.34 - k * 0.03, 3.1, 6), trunkM);
    seg.position.set(Math.cos(dir) * lean * 3.1 * (k + 0.5), 3.1 * (k + 0.5), Math.sin(dir) * lean * 3.1 * (k + 0.5));
    seg.rotation.z = -Math.cos(dir) * lean; seg.rotation.x = Math.sin(dir) * lean; seg.castShadow = true; g.add(seg);
  }
  const crown = new THREE.Group(); crown.position.set(Math.cos(dir) * lean * 9.3, 9.2, Math.sin(dir) * lean * 9.3); g.add(crown);
  for (let k = 0; k < 9; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 9 * Math.PI * 2 + seed; crown.add(piv);
    const arm = new THREE.Group(); arm.rotation.z = -0.35 - (k % 3) * 0.18; piv.add(arm);
    const f = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.07, 0.8), k % 2 ? frondM : frond2); f.position.x = 1.8; f.castShadow = true; arm.add(f);
  }
  const dates = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), kit.mat(0xb5652e)); dates.position.set(0, -0.5, 0); crown.add(dates);
  g.userData.sway = t => { crown.rotation.z = Math.sin(t * 1.3 + seed) * 0.06; crown.rotation.x = Math.cos(t * 1.1 + seed) * 0.05; };
  return g;
}

// goat along +X; userData.walk(t, moving)
export function goat(kit, parent, color = 0xf1ece2, seed = 0) {
  const g = new THREE.Group();
  kit.box(g, [1.0, 0.5, 0.42], color, [0, 0.5, 0]);
  const head = new THREE.Group(); head.position.set(0.55, 0.85, 0); g.add(head);
  kit.box(head, [0.36, 0.3, 0.26], color, [0.08, -0.05, 0]);
  kit.box(head, [0.06, 0.28, 0.06], 0x5a4a3a, [-0.02, 0.18, 0.08]); kit.box(head, [0.06, 0.28, 0.06], 0x5a4a3a, [-0.02, 0.18, -0.08]);
  kit.box(head, [0.08, 0.16, 0.08], 0x3a3027, [0.22, -0.28, 0]);
  const tail = kit.box(g, [0.18, 0.08, 0.08], color, [-0.55, 0.78, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.36, 0.14], [0.36, -0.14], [-0.36, 0.14], [-0.36, -0.14]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 0.5, dz); g.add(piv);
    kit.box(piv, [0.09, 0.5, 0.09], 0x5a4a3a, [0, -0.5, 0]); legs.push(piv);
  }
  g.userData.walk = (t, moving = true) => {
    legs.forEach((l, k) => (l.rotation.z = moving ? Math.sin(t * 9 + seed + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI / 2 : 0)) * 0.45 : 0));
    head.rotation.z = moving ? Math.sin(t * 4.5 + seed) * 0.12 : -0.35 + Math.sin(t * 2 + seed) * 0.25;
    tail.rotation.y = Math.sin(t * 12 + seed) * 0.6;
  };
  parent.add(g); return g;
}

// donkey along +X with saddle bags
export function donkey(kit, parent, seed = 0) {
  const g = goat(kit, parent, 0x8c8279, seed);
  g.scale.set(1.5, 1.6, 1.5);
  kit.box(g, [0.5, 0.35, 0.62], 0xb5552e, [0, 0.82, 0]);
  kit.box(g, [0.06, 0.26, 0.08], 0x8c8279, [0.5, 1.12, 0.08]); kit.box(g, [0.06, 0.26, 0.08], 0x8c8279, [0.5, 1.12, -0.08]);
  return g;
}

// robed person (robe cone + head wrap); faces +X; userData.walk(t)
const robeGeo = new THREE.ConeGeometry(0.42, 1.35, 8), headGeo = new THREE.SphereGeometry(0.19, 10, 8);
export function robed(kit, parent, [x, y, z] = [0, 0, 0], color = 0xf2ede2, wrap = 0xffffff, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const robe = new THREE.Mesh(robeGeo, kit.mat(color)); robe.position.y = 0.68; robe.castShadow = true; body.add(robe);
  const head = new THREE.Mesh(headGeo, kit.mat(0x6b4a34)); head.position.y = 1.5; head.castShadow = true; body.add(head);
  kit.box(body, [0.42, 0.16, 0.42], wrap, [0, 1.6, 0]);
  const arm = new THREE.Group(); arm.position.set(0, 1.18, 0.26); body.add(arm);
  kit.box(arm, [0.13, 0.6, 0.13], color, [0, -0.3, 0]);
  g.userData.body = body; g.userData.arm = arm;
  g.userData.walk = (t, on = true) => { body.position.y = on ? Math.abs(Math.sin(t * 7 + seed)) * 0.07 : 0; arm.rotation.z = on ? Math.sin(t * 7 + seed) * 0.5 : 0; };
  return g;
}

// person with a pick that swings; userData.swing(t)
export function digger(kit, parent, pos, color = 0xe9dfcf, phase = 0) {
  const p = robed(kit, parent, pos, color, 0xffffff, phase);
  const arm = p.userData.arm;
  kit.box(arm, [0.07, 1.2, 0.07], 0x8a6a4a, [0.25, -0.6, 0]);
  kit.box(arm, [0.6, 0.1, 0.1], 0x5d6470, [0.25, -1.15, 0]);
  p.userData.swing = t => { const k = (Math.sin(t * 7 + phase) + 1) / 2; arm.rotation.z = 2.4 - k * 2.0; p.userData.body.rotation.z = -0.15 * k; };
  return p;
}

// small cat facing +X; userData.hiss(k)
export function cat(kit, parent, color = 0xd99a52) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [0.55, 0.26, 0.24], color, [0, 0.18, 0]);
  const head = new THREE.Group(); head.position.set(0.32, 0.42, 0); g.add(head);
  kit.box(head, [0.26, 0.22, 0.24], color, [0, 0, 0], { center: true });
  for (const s of [1, -1]) { const e = kit.box(head, [0.05, 0.12, 0.08], color, [0.02, 0.12, 0.07 * s], { center: true }); e.rotation.x = 0.3 * s; }
  for (const s of [1, -1]) kit.box(head, [0.03, 0.05, 0.05], 0x2bd65a, [0.135, 0.03, 0.06 * s], { center: true, emissive: 0x1a8a3a, emissiveIntensity: 0.8 });
  const tail = new THREE.Group(); tail.position.set(-0.27, 0.25, 0); g.add(tail);
  kit.box(tail, [0.06, 0.42, 0.06], color, [0, 0.2, 0]);
  for (const [dx, dz] of [[0.2, 0.08], [0.2, -0.08], [-0.2, 0.08], [-0.2, -0.08]]) kit.box(g, [0.06, 0.1, 0.06], color, [dx, 0, dz]);
  g.userData.head = head;
  g.userData.hiss = (k, t) => { g.scale.set(1, 1 + 0.25 * k, 1); tail.rotation.z = -0.3 + Math.sin(t * 9) * 0.3 * k; head.rotation.z = 0.15 * k; };
  return g;
}

// thermometer: white tube + red column (set level 0..1)
export function thermometer(kit, parent, [x, y, z], h = 4) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.box(g, [0.7, h, 0.35], 0xffffff, [0, 0.4, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 })); bulb.position.y = 0.45; g.add(bulb);
  const col = kit.box(g, [0.3, 1, 0.4], 0xe8402f, [0, 0.6, 0], { emissive: 0xe8402f, emissiveIntensity: 0.3 });
  col.geometry = col.geometry.clone(); col.geometry.translate(0, 0.5, 0); col.position.y = 0.6;
  g.userData.set = k => { col.scale.y = Math.max(0.05, k * (h - 0.6)); };
  g.userData.set(0.5);
  return g;
}

// dust motes wrapped into a box around an anchor that follows the camera (parallax past the lens)
export function dustCloud(parent, n = 220, seed = 3) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.06 + R() * 0.1 });
  const ca = new THREE.Color(0x8a5232), cb = new THREE.Color(0xfff4e0);
  P.forEach((p, i) => m.setColorAt(i, i % 2 ? ca : cb)); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 14, scale = 1) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + Math.sin(t * p.sp + i) * 0.4 + t * 0.6, wy = p.b * 61 + t * 0.25 * p.sp, wz = p.c * 89 + Math.cos(t * p.sp * 0.7 + i) * 0.4;
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      o.rotation.set(t * p.sp, t * 0.7, 0); o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
