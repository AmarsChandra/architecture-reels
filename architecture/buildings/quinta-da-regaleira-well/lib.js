// Regaleira well helpers: geometry constants, instanced boxes, follow shots, camera-locked HUD labels,
// live text sprite, helix maths, garden props.
import * as THREE from 'three';

export const R = 4.6;            // inner radius of the shaft wall
export const WALL = 0.9;         // wall thickness
export const DEP = 27;           // depth (m)
export const LV = 3;             // height between landings
export const NLAND = 9;
export const RH = 1.5;           // stone ring height
export const NR = 18;            // rings
export const NB = 22;            // blocks per ring
export const SW = 1.3;           // stair width (radial)
export const CLIFF = 34;         // x of the cliff face down to the lake terrace
export const LOW = -27;          // lower terrace level

// helix: turn k spans angle [k*2pi, (k+1)*2pi); first 300 deg descend 3 m, last 60 deg is the landing
const TURN = Math.PI * 2, RAMP = TURN * 300 / 360;
export function helixY(phi) {
  const k = Math.floor(phi / TURN), a = phi - k * TURN;
  return a < RAMP ? -LV * k - LV * (a / RAMP) : -LV * (k + 1);
}
export function helixPos(phi, r = R - SW / 2) {
  return [r * Math.cos(phi), helixY(phi), r * Math.sin(phi)];
}

export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; m.userData.list = list; parent.add(m); return m;
}
// rescale instances: k(i) in 0..1
const _d = new THREE.Object3D();
export function instScale(m, kf) {
  const L = m.userData.list;
  L.forEach((o, i) => {
    const k = Math.max(0.0001, kf(i, o));
    _d.position.set(...o.p); _d.rotation.set(0, o.r || 0, 0); _d.scale.set(o.s[0] * (o.kx === false ? 1 : k), o.s[1] * k, o.s[2] * (o.kz === false ? 1 : k)); _d.updateMatrix(); m.setMatrixAt(i, _d.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
}

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, up } = s.fn(t, u);
      dir.cam.position.set(...pos);
      dir.cam.up.set(...(up || [0, 1, 0]));
      dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hudPlace(s, cam, ox, oy, D = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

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

// fern: a fan of tilted fronds
export function fern(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const cols = [0x4f9a45, 0x5fae4e, 0x3f8a3c];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed;
    const piv = new THREE.Group(); piv.rotation.y = a; g.add(piv);
    const f = kit.box(piv, [1.5, 0.06, 0.35], cols[(i + seed * 3 | 0) % 3], [0.75, 0, 0], { center: true });
    piv.rotation.z = 0; f.rotation.z = 0.55; f.position.y = 0.4;
  }
  return g;
}
// tall forest tree with a high crown
export function tallTree(kit, parent, [x, y, z], h = 9, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h, 7), kit.mat(seed % 2 ? 0x7a5a3e : 0x8e6b4a));
  tr.position.y = h / 2; tr.castShadow = true; g.add(tr);
  const cols = [0x5f9e4a, 0x6fae55, 0x4e8c41];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 - i * 0.4, 0), kit.mat(cols[(i + seed) % 3]));
    c.position.set(Math.sin(i * 2 + seed) * 0.8, h - 0.5 + i * 1.3, Math.cos(i * 2 + seed) * 0.8); c.castShadow = true; g.add(c);
  }
  return g;
}
// Sintra house with terracotta roof
export function house(kit, parent, [x, y, z], w, d, h, color, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], color, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.05, 1.8, 4), kit.mat(0xc8653d));
  roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414); roof.position.y = h + 0.9; roof.castShadow = true; g.add(roof);
  kit.box(g, [0.9, 1.8, 0.15], 0x5a3a28, [w * 0.2, 0, d / 2]);
  kit.box(g, [0.8, 0.9, 0.15], 0x3d5a6e, [-w * 0.25, h * 0.55, d / 2]);
  return g;
}
