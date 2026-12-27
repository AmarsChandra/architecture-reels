// Derinkuyu helpers: instanced boxes, follow shots + camera-locked HUD overlays, live text sprite,
// village props (stone houses, fairy chimneys, sheep, donkey cart), thermometer, digger with pick.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?: rotZ}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, 0, o.r || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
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

// ---------- Wieliczka props ----------
// person holding a pick that swings; returns group with userData.swing(t)
export function miner(kit, parent, pos, phase = 0) {
  const p = kit.person(parent, pos, 1);
  const arm = new THREE.Group(); arm.position.set(0, 1.25, 0); p.add(arm);
  kit.box(arm, [0.08, 1.2, 0.08], 0x8a6a4a, [0.25, -0.3, 0]);
  kit.box(arm, [0.7, 0.12, 0.12], 0x5d6470, [0.25, 0.85, 0]);
  const lamp = kit.box(p, [0.22, 0.22, 0.22], 0xffd27a, [0, 1.62, 0.12], { emissive: 0xffb02e, emissiveIntensity: 2 });
  p.userData.swing = t => { const k = (Math.sin(t * 7 + phase) + 1) / 2; arm.rotation.z = -0.3 - k * 1.5; };
  return p;
}

// town house: walls + 4-sided pyramid roof + windows/door
export function house(kit, parent, [x, z], w, d, h, wall, roof, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], wall, [0, 0, 0]);
  const r = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.02, h * 0.55, 4), kit.mat(roof));
  r.rotation.y = Math.PI / 4; r.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  r.position.y = h + h * 0.275; r.castShadow = r.receiveShadow = true; g.add(r);
  kit.box(g, [1.0, 1.9, 0.2], 0x5a3a28, [w * 0.2, 0, d / 2]);
  for (const sx of [-0.28, 0.28]) kit.box(g, [0.8, 0.9, 0.2], 0x3d4a57, [w * sx, h * 0.55, d / 2]);
  for (const sz of [-1, 1]) for (const fz of [-0.25, 0.25]) for (const fy of h > 5 ? [0.3, 0.68] : [0.45]) kit.box(g, [0.2, 0.9, 0.8], 0x3d4a57, [sz * w / 2, h * fy, d * fz]);
  for (const fy of h > 5 ? [0.3, 0.68] : [0.45]) for (const fx of [-0.3, 0, 0.3]) kit.box(g, [0.8, 0.9, 0.2], 0x3d4a57, [w * fx, h * fy, -d / 2]);
  kit.box(g, [w + 0.1, 0.25, d + 0.1], 0xcdb898, [0, h * 0.18, 0]);
  return g;
}

// horse: box body, neck, head, 4 legs with walk cycle (faces +x)
export function horse(kit, parent, color = 0x7a5232) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.0, 0.9, 0.75], color, [0, 1.05, 0]);
  const neck = kit.box(g, [0.45, 0.95, 0.4], color, [0.95, 1.55, 0]); neck.rotation.z = -0.5;
  kit.box(g, [0.75, 0.38, 0.36], color, [1.35, 2.0, 0]);
  kit.box(g, [0.12, 0.7, 0.12], 0x2b2522, [-1.05, 1.2, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.75, 0.24], [0.75, -0.24], [-0.75, 0.24], [-0.75, -0.24]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 1.1, dz); g.add(piv);
    kit.box(piv, [0.16, 1.1, 0.16], color, [0, -1.1, 0]); legs.push(piv);
  }
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.45));
  return g;
}

// log-cabin crib: alternating pairs of logs. Returns {g, layers:[group]} (layer k sits at y = k*th)
export function crib(kit, parent, [x, y, z], size, height, th = 0.45, color = 0xa0703f) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const n = Math.max(2, Math.round(height / th)), layers = [];
  const geo = new THREE.CylinderGeometry(th / 2, th / 2, size + th, 7); geo.rotateZ(Math.PI / 2);
  const m = kit.mat(color), m2 = kit.mat(0x8c5f34);
  for (let k = 0; k < n; k++) {
    const L = new THREE.Group(); L.position.y = th / 2 + k * (height - th) / (n - 1); g.add(L);
    for (const s of [-1, 1]) {
      const log = new THREE.Mesh(geo, k % 3 ? m : m2); log.castShadow = log.receiveShadow = true;
      if (k % 2) { log.rotation.y = Math.PI / 2; log.position.x = s * size / 2; } else log.position.z = s * size / 2;
      L.add(log);
    }
    layers.push(L);
  }
  return { g, layers };
}

// Eiffel-like lattice tower silhouette, base at y=0, height h
export function lattice(kit, parent, [x, y, z], h, color = 0x8a6a55) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const m = kit.mat(color, { transparent: true, opacity: 0.8, unique: true });
  const b = h * 0.18;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    kit.rod(g, [sx * b, 0, sz * b], [sx * b * 0.12, h * 0.62, sz * b * 0.12], h * 0.018, 0, { material: m, shadow: true });
  }
  for (const [yy, s] of [[h * 0.18, 0.72], [h * 0.38, 0.42], [h * 0.62, 0.14]]) kit.box(g, [b * 2 * s + 1, h * 0.02, b * 2 * s + 1], 0, [0, yy, 0], { material: m });
  kit.rod(g, [0, h * 0.62, 0], [0, h, 0], h * 0.012, 0, { material: m });
  return g;
}
