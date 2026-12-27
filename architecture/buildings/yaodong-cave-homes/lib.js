// Yaodong helpers: instancing, follow shots + camera-locked HUD overlays, villagers, donkey, thermometer,
// dust/snow particles, arch shapes, paper textures.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], ry?, c?(color)}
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
// instanced arbitrary geometry: list of {p, s:[sx,sy,sz], rx, ry, c?}
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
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
export function toNDC(cam, p) { _p.copy(p).project(cam); return [_p.x, _p.y]; }

// ---------- shapes ----------
// arch opening: width w, straight walls to `spring`, semicircular top (radius w/2); base at (cx, y0)
export function archPath(P, cx, y0, w = 3, spring = 1.5) {
  const r = w / 2;
  P.moveTo(cx - r, y0); P.lineTo(cx + r, y0); P.lineTo(cx + r, y0 + spring);
  P.absarc(cx, y0 + spring, r, 0, Math.PI, false); P.lineTo(cx - r, y0);
  return P;
}
export const archShape = (cx, y0, w, spring) => archPath(new THREE.Shape(), cx, y0, w, spring);
export const archHole = (cx, y0, w, spring) => archPath(new THREE.Path(), cx, y0, w, spring);
export const archTop = (x, w = 3, spring = 1.5) => { const r = w / 2; return Math.abs(x) >= r ? spring : spring + Math.sqrt(r * r - x * x); };

// paper window canvas texture for an arch 3 wide x 3 tall (ShapeGeometry uv = shape xy -> repeat/offset)
export function paperCanvas({ lattice = false, hole = null, warm = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = warm ? '#fff1d2' : '#f4ead6'; g.fillRect(0, 0, 512, 512);
  let s = 11; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(160,130,90,${0.05 + R() * 0.08})`; g.fillRect(R() * 512, R() * 512, 2 + R() * 10, 1 + R() * 2); }
  const X = x => (x + 1.5) / 3 * 512, Y = y => 512 - y / 3 * 512;
  if (lattice) {
    // lower boards + door + lattice grid + red cuts, for distant caves
    g.fillStyle = '#7a4a2a'; g.fillRect(X(-1.5), Y(0.9), 512, 512);
    g.fillStyle = '#5d3520'; g.fillRect(X(-0.55), Y(2.1), X(0.55) - X(-0.55), 512);
    g.strokeStyle = '#6a3e22'; g.lineWidth = 9;
    for (let k = 1; k < 8; k++) { const x = -1.5 + k * 0.375; g.beginPath(); g.moveTo(X(x), Y(0.9)); g.lineTo(X(x), 0); g.stroke(); }
    for (let k = 3; k < 8; k++) { const y = k * 0.4; g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(512, Y(y)); g.stroke(); }
    g.fillStyle = '#d42a2a';
    for (const [x, y] of [[-1.0, 1.6], [1.0, 1.6], [-0.7, 2.5], [0.7, 2.5]]) { g.save(); g.translate(X(x), Y(y)); g.rotate(Math.PI / 4); g.fillRect(-14, -14, 28, 28); g.restore(); }
  }
  if (hole) {
    // pigeon silhouette punched through the paper, centred at hole.x, hole.y (metres), size hole.s
    g.save(); g.globalCompositeOperation = 'destination-out'; g.translate(X(hole.x), Y(hole.y)); const k = hole.s / 3 * 512;
    g.beginPath(); g.ellipse(0, 0, 0.42 * k, 0.26 * k, 0, 0, Math.PI * 2); g.fill();             // body
    g.beginPath(); g.arc(0.38 * k, -0.24 * k, 0.15 * k, 0, Math.PI * 2); g.fill();               // head
    g.beginPath(); g.moveTo(0.5 * k, -0.27 * k); g.lineTo(0.68 * k, -0.22 * k); g.lineTo(0.5 * k, -0.18 * k); g.fill(); // beak
    g.beginPath(); g.moveTo(-0.1 * k, -0.1 * k); g.lineTo(-0.35 * k, -0.62 * k); g.lineTo(0.18 * k, -0.15 * k); g.fill(); // wing up
    g.beginPath(); g.moveTo(-0.05 * k, 0.1 * k); g.lineTo(-0.3 * k, 0.55 * k); g.lineTo(0.15 * k, 0.12 * k); g.fill();   // wing down
    g.beginPath(); g.moveTo(-0.35 * k, -0.05 * k); g.lineTo(-0.72 * k, -0.16 * k); g.lineTo(-0.7 * k, 0.12 * k); g.fill(); // tail
    // ragged rim
    for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(t) * 0.42 * k, Math.sin(t) * 0.26 * k, (0.03 + R() * 0.04) * k, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(1 / 3, 1 / 3); tex.offset.set(0.5, 0);
  return tex;
}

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
// villager: padded jacket, trousers, white head towel; faces +X. userData.walk(t, on)
export function villager(kit, parent, [x, y, z] = [0, 0, 0], jacket = 0x2f3f66, seed = 0, towel = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.16, 0.78, 0.16], 0x2a2a2e, [0, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.62, 0.5], jacket, [0, 0.74, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0xc99568)); head.position.y = 1.55; head.castShadow = true; body.add(head);
  if (towel) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.12, 10), kit.mat(0xf6f3ea)); w.position.y = 1.62; body.add(w); kit.box(body, [0.1, 0.1, 0.06], 0xf6f3ea, [-0.03, 1.6, 0.17]); }
  else kit.box(body, [0.36, 0.1, 0.36], 0x222222, [0, 1.62, 0]);
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.3, 0.28 * s); body.add(piv); kit.box(piv, [0.13, 0.56, 0.13], jacket, [0, -0.56, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head };
  g.userData.walk = (t, on = true) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => (a.rotation.z = k * Math.sin(t * 7 + seed + i * Math.PI + Math.PI) * 0.45));
    body.position.y = k * Math.abs(Math.sin(t * 7 + seed)) * 0.05;
  };
  return g;
}

// donkey along +X with saddle bags; userData.walk(t, moving)
export function donkey(kit, parent, seed = 0) {
  const g = new THREE.Group(), col = 0x8c8279;
  kit.box(g, [1.0, 0.5, 0.42], col, [0, 0.5, 0]);
  const head = new THREE.Group(); head.position.set(0.55, 0.85, 0); g.add(head);
  kit.box(head, [0.42, 0.3, 0.26], col, [0.1, -0.05, 0]);
  kit.box(head, [0.06, 0.3, 0.08], col, [-0.02, 0.2, 0.08]); kit.box(head, [0.06, 0.3, 0.08], col, [-0.02, 0.2, -0.08]);
  kit.box(head, [0.12, 0.16, 0.24], 0xd9d0c4, [0.3, -0.18, 0]);
  const tail = kit.box(g, [0.18, 0.08, 0.08], col, [-0.55, 0.78, 0]);
  kit.box(g, [0.5, 0.32, 0.62], 0xb5552e, [0, 0.78, 0]);
  kit.box(g, [0.36, 0.3, 0.16], 0xe2c25c, [0, 0.62, 0.36]); kit.box(g, [0.36, 0.3, 0.16], 0xe2c25c, [0, 0.62, -0.36]);
  const legs = [];
  for (const [dx, dz] of [[0.36, 0.14], [0.36, -0.14], [-0.36, 0.14], [-0.36, -0.14]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 0.5, dz); g.add(piv);
    kit.box(piv, [0.09, 0.5, 0.09], 0x5a4a3a, [0, -0.5, 0]); legs.push(piv);
  }
  g.scale.set(1.5, 1.6, 1.5);
  g.userData.walk = (t, moving = true) => {
    legs.forEach((l, k) => (l.rotation.z = moving ? Math.sin(t * 8 + seed + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI / 2 : 0)) * 0.45 : 0));
    head.rotation.z = moving ? Math.sin(t * 4 + seed) * 0.12 : -0.3 + Math.sin(t * 2 + seed) * 0.2;
    tail.rotation.y = Math.sin(t * 10 + seed) * 0.6;
  };
  parent.add(g); return g;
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

// particles wrapped into a box around a moving centre (dust, snow). userData.update(t, centre, size, scale, vel)
export function particleCloud(parent, n, colors, seed = 3, geo = new THREE.BoxGeometry(1, 1, 1)) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.06 + R() * 0.1 });
  const cs = colors.map(c => new THREE.Color(c));
  P.forEach((p, i) => m.setColorAt(i, cs[i % cs.length])); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 14, scale = 1, vel = [0.6, 0.25, 0], wob = 0.4) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + Math.sin(t * p.sp + i) * wob + t * vel[0] * (0.6 + p.sp), wy = p.b * 61 + t * vel[1] * p.sp, wz = p.c * 89 + Math.cos(t * p.sp * 0.7 + i) * wob + t * vel[2];
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      o.rotation.set(t * p.sp, t * 0.7, 0); o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
