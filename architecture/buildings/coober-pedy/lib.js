// Coober Pedy helpers: instanced boxes, follow shots + camera-locked HUD overlays, live text sprite,
// outback props (tin shack, blower truck, warning sign, tunnelling machine, digger, thermometer, dust motes).
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d]}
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
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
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
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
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
// corrugated-iron shack, built from parts that can drop in: returns {g, parts:[{m, home}] , roof}
export function tinShack(kit, parent, [x, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  const C = 0xa9b0b5, parts = [];
  const add = m => { parts.push({ m, home: m.position.clone() }); return m; };
  add(kit.box(g, [6, 2.6, 0.15], C, [0, 0, -2]));
  add(kit.box(g, [6, 2.6, 0.15], C, [0, 0, 2]));
  add(kit.box(g, [0.15, 2.6, 4], C, [-3, 0, 0]));
  add(kit.box(g, [0.15, 2.6, 4], C, [3, 0, 0]));
  const roof = add(kit.box(g, [6.6, 0.15, 4.8], 0xbfc6ca, [0, 2.6, 0], { unique: true }));
  roof.rotation.z = 0.06;
  for (let k = 0; k < 9; k++) add(kit.box(g, [0.12, 0.12, 4.9], 0x8e959c, [-3 + k * 0.75, 2.78 + 0.18 - k * 0.045, 0]));
  add(kit.box(g, [1.1, 2.0, 0.2], 0x5a3a28, [1.4, 0, 2.05]));
  add(kit.box(g, [1.2, 0.9, 0.2], 0x2f3a44, [-1.4, 1.2, 2.05]));
  return { g, parts, roof };
}

// blower truck: flatbed truck carrying a tall vacuum tank that spits a dust plume
export function blowerTruck(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.0, 2.2, 2.4], 0xe8b13a, [3.2, 0.6, 0]);
  kit.box(g, [1.6, 0.8, 2.3], 0x2d3a46, [3.6, 1.9, 0]);
  kit.box(g, [8.6, 0.5, 2.5], 0x4a4f55, [-0.6, 0.6, 0]);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 6.5, 14), kit.mat(0xd9dde0)); tank.position.set(-1.8, 4.4, 0); tank.castShadow = true; g.add(tank);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.5, 14), kit.mat(0xd9dde0)); cone.rotation.x = Math.PI; cone.position.set(-1.8, 0.75 + 0.6, 0); g.add(cone);
  kit.box(g, [0.35, 3.0, 0.35], 0x8e959c, [-3.6, 7.6, 0]);
  const wheels = [];
  for (const [dx, dz] of [[3.2, 1.25], [3.2, -1.25], [-2, 1.25], [-2, -1.25], [-3.6, 1.25], [-3.6, -1.25]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.6, dz); g.add(w); wheels.push(w);
  }
  g.userData.spin = d => wheels.forEach(w => (w.rotation.y = d));
  g.userData.top = new THREE.Vector3(-3.6, 10.8, 0);
  return g;
}

// yellow warning sign on a post
export function warnSign(kit, parent, [x, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [0.15, 2.2, 0.15], 0x6b5a48, [0, 0, 0]);
  const b = kit.box(g, [1.5, 1.5, 0.12], 0xf2c230, [0, 1.6, 0.1]); b.rotation.z = Math.PI / 4;
  const e = kit.box(g, [1.62, 1.62, 0.08], 0x1b1b1b, [0, 1.54, 0.04]); e.rotation.z = Math.PI / 4;
  kit.box(g, [0.16, 0.55, 0.06], 0x1b1b1b, [0, 2.15, 0.18]);
  kit.box(g, [0.16, 0.16, 0.06], 0x1b1b1b, [0, 1.88, 0.18]);
  return g;
}

// tunnelling machine: tracked body + boom with a spinning cutter head; returns group with .run(t)
export function tunneller(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.2, 0.6, 2.4], 0x2b2b2b, [0, 0, 0]);
  kit.box(g, [3.6, 1.2, 2.0], 0xf2b632, [-0.2, 0.6, 0]);
  kit.box(g, [1.0, 0.9, 1.0], 0x2d3a46, [-1.4, 1.8, 0]);
  const boom = new THREE.Group(); boom.position.set(1.4, 1.4, 0); g.add(boom);
  kit.box(boom, [2.6, 0.6, 0.7], 0xe0a020, [1.3, -0.3, 0]);
  const head = new THREE.Group(); head.position.set(2.9, 0, 0); boom.add(head);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.3, 10), kit.mat(0x8e959c)); drum.rotation.x = Math.PI / 2; head.add(drum);
  for (let k = 0; k < 10; k++) { const tooth = kit.box(head, [0.22, 0.22, 0.22], 0x555b61, [0, 0, 0], { center: true }); const a = k / 10 * Math.PI * 2; tooth.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, ((k % 3) - 1) * 0.4); }
  const lamp = kit.box(g, [0.3, 0.3, 0.3], 0xfff2c0, [1.6, 1.7, 0.7], { emissive: 0xffd27a, emissiveIntensity: 2 });
  g.userData.run = t => { head.rotation.z = -t * 14; boom.rotation.z = Math.sin(t * 1.7) * 0.25 + 0.05; };
  g.userData.headWorld = () => head.getWorldPosition(new THREE.Vector3());
  return g;
}

// person holding a pick that swings; returns group with .swing(t)
export function digger(kit, parent, pos, phase = 0) {
  const p = kit.person(parent, pos, 1);
  const arm = new THREE.Group(); arm.position.set(0, 1.25, 0); p.add(arm);
  kit.box(arm, [0.08, 1.2, 0.08], 0x8a6a4a, [0.25, 0.3, 0]);
  kit.box(arm, [0.7, 0.12, 0.12], 0x5d6470, [0.25, 0.85, 0]);
  kit.box(p, [0.5, 0.18, 0.5], 0xf2c230, [0, 1.66, 0]);   // hard hat
  p.userData.swing = t => { const k = (Math.sin(t * 7 + phase) + 1) / 2; arm.rotation.z = -0.3 - k * 1.5; };
  return p;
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

// dust motes fixed in the world (wrapped into a box around an anchor that follows the camera), so they
// parallax past the lens as the camera moves; half dark ochre, half bright, for contrast on pale rock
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
