// Sassi di Matera helpers: instanced boxes (with per-instance colour), follow shots + camera-locked HUD,
// path sampling, small animated props (digger, sheep, donkey with cart, thermometer).
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], c?: colour}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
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
export function liveLabel(parent, worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// polyline sampling: pts [[x,y,z]...], k in 0..1 by length
export function makePath(pts) {
  const V = pts.map(p => new THREE.Vector3(...p)), seg = [];
  let L = 0; for (let i = 1; i < V.length; i++) { const d = V[i].distanceTo(V[i - 1]); seg.push(d); L += d; }
  return {
    len: L,
    at(k, out = new THREE.Vector3()) {
      let d = Math.min(Math.max(k, 0), 1) * L;
      for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) return out.copy(V[i]).lerp(V[i + 1], seg[i] ? Math.min(1, d / seg[i]) : 0); d -= seg[i]; }
      return out.copy(V[V.length - 1]);
    },
  };
}

// person holding a pick that swings; returns person group with .swing(t)
export function digger(kit, parent, pos, phase = 0, rotY = 0) {
  const p = kit.person(parent, pos, 1); p.rotation.y = rotY;
  const arm = new THREE.Group(); arm.position.set(0, 1.25, 0); p.add(arm);
  kit.box(arm, [0.08, 1.2, 0.08], 0x8a6a4a, [0.25, -0.3, 0]);
  kit.box(arm, [0.7, 0.12, 0.12], 0x5d6470, [0.25, 0.85, 0]);
  p.userData.swing = t => { const k = (Math.sin(t * 8 + phase) + 1) / 2; arm.rotation.z = -0.3 - k * 1.5; };
  return p;
}

export function sheep(kit, parent, scale = 1) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.1, 0.65, 0.65], 0xf4f1ea, [0, 0.45, 0]);
  kit.box(g, [0.35, 0.38, 0.32], 0x2b2522, [0.65, 0.8, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.38, 0.2], [0.38, -0.2], [-0.38, 0.2], [-0.38, -0.2]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 0.48, dz); g.add(piv);
    kit.box(piv, [0.12, 0.48, 0.12], 0x2b2522, [0, -0.48, 0]); legs.push(piv);
  }
  g.scale.setScalar(scale);
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 9 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.45));
  return g;
}

// donkey pulling a cart loaded with stone blocks; .walk(t)
export function donkeyCart(kit, parent, blockColor = 0xeadbb8) {
  const g = new THREE.Group(); parent.add(g);
  const C = 0x8d7f74;
  kit.box(g, [1.6, 0.8, 0.6], C, [1.3, 0.9, 0]);
  kit.box(g, [0.6, 0.5, 0.4], C, [2.25, 1.45, 0]);
  for (const s of [1, -1]) kit.box(g, [0.1, 0.4, 0.1], 0x3b342f, [2.1, 1.85, 0.12 * s]);
  const legs = [];
  for (const [dx, dz] of [[1.8, 0.2], [1.8, -0.2], [0.8, 0.2], [0.8, -0.2]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 0.9, dz); g.add(piv);
    kit.box(piv, [0.15, 0.9, 0.15], C, [0, -0.9, 0]); legs.push(piv);
  }
  kit.box(g, [2.4, 0.25, 1.6], 0x8a6a4a, [-0.9, 0.7, 0]);
  const wheels = [];
  for (const dz of [0.9, -0.9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 10), kit.mat(0x5a3a28)); w.rotation.x = Math.PI / 2; w.position.set(-0.9, 0.6, dz); g.add(w); wheels.push(w); }
  for (let i = 0; i < 4; i++) kit.box(g, [0.9, 0.55, 0.6], blockColor, [-1.5 + (i % 2) * 1.0, 0.83 + Math.floor(i / 2) * 0.55, (i % 2 - 0.5) * 0.3]);
  kit.person(g, [3.1, 0, 0.6], 1);
  g.userData.walk = t => { legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + (i % 2 ? Math.PI : 0)) * 0.4)); wheels.forEach(w => (w.rotation.y = -t * 3)); };
  return g;
}

// person carrying a block on the shoulder (bobbing)
export function carrier(kit, parent, blockColor = 0xeadbb8) {
  const p = kit.person(parent, [0, 0, 0], 1);
  kit.box(p, [0.8, 0.45, 0.5], blockColor, [0, 1.75, 0]);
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
  g.userData.set(0.3);
  return g;
}
