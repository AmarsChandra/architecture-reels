// Chand Baori helpers: pit geometry constants, instanced boxes, follow shots + camera-locked HUD labels,
// live text sprite, village props (houses, auto-rickshaw, tractor, camel cart), temple, rain.
import * as THREE from 'three';

// ---------- pit geometry (metres). Pit centre at the origin, ground at y = 0, north = -z.
export const A = 17.5;          // half-width of the square opening (~35 m a side)
export const LH = 1.5;          // level height
export const INS = 1.0;         // inset per level (inverted pyramid)
export const NL = 13;           // levels
export const BOT = -NL * LH;    // floor of the pit
export const sOf = k => A - k * INS;                                   // half-width of the void of level k
export const levelAt = y => Math.min(NL - 1, Math.max(0, Math.floor(-y / LH)));
export const STEPS = { n: 10, run: 0.28, depth: 0.55 };               // one flight: 10 steps

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d]}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD labels locked to the camera).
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

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hudPlace(s, cam, ox, oy, D = 12) {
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

// ---------- village props ----------
export const HOUSE_COLORS = [0xe9b8a0, 0xf0d9a8, 0x9ec3d8, 0xf3ede2, 0xd99a6c, 0xe7c98f];
export function house(kit, parent, [x, z], w, d, h, color, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], color, [0, 0, 0]);
  kit.box(g, [w + 0.3, 0.5, d + 0.3], 0xf6efe2, [0, h, 0]);                 // parapet band
  kit.box(g, [1.1, 2.0, 0.2], 0x5a3a28, [w * 0.2, 0, d / 2]);                // door
  kit.box(g, [0.9, 0.9, 0.2], 0x3d4a57, [-w * 0.25, h * 0.55, d / 2]);       // window
  return g;
}

export function autoRickshaw(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 1.0, 1.4], 0x2e9e5b, [0, 0.35, 0]);
  kit.box(g, [2.2, 0.9, 1.45], 0xf2c14e, [-0.2, 1.3, 0]);
  kit.box(g, [2.4, 0.15, 1.5], 0x1d1d1d, [-0.2, 2.2, 0]);
  for (const [dx, dz] of [[1.0, 0], [-0.9, 0.6], [-0.9, -0.6]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w);
  }
  return g;
}

export function tractor(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 1.1, 1.2], 0xd2412f, [0.4, 0.7, 0]);
  kit.box(g, [1.0, 1.3, 1.4], 0xd2412f, [-0.8, 0.9, 0]);
  kit.box(g, [0.15, 0.9, 0.15], 0x333333, [1.2, 1.8, 0.3]);
  const wheels = [];
  for (const [dx, r, dz] of [[-0.8, 0.85, 0.95], [-0.8, 0.85, -0.95], [1.3, 0.45, 0.75], [1.3, 0.45, -0.75]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, r, dz); g.add(w); wheels.push(w);
  }
  kit.person(g, [-0.8, 1.2, 0], 0.9);
  // trailer of fodder
  kit.box(g, [3.2, 0.9, 1.9], 0x8a6a4a, [-3.6, 0.6, 0]);
  kit.box(g, [3.0, 1.0, 1.7], 0xe4c76a, [-3.6, 1.5, 0]);
  return g;
}

export function camelCart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const C = 0xc89a63;
  kit.box(g, [2.4, 1.0, 0.9], C, [1.6, 1.6, 0]);                              // body
  kit.box(g, [1.0, 0.7, 0.8], C, [1.5, 2.5, 0]);                              // hump
  const neck = kit.box(g, [0.35, 1.3, 0.35], C, [2.9, 1.9, 0]); neck.rotation.z = -0.5;
  kit.box(g, [0.8, 0.4, 0.4], C, [3.4, 2.75, 0]);                             // head
  const legs = [];
  for (const [dx, dz] of [[2.4, 0.3], [2.4, -0.3], [0.8, 0.3], [0.8, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 1.6, dz); g.add(piv);
    kit.box(piv, [0.22, 1.6, 0.22], C, [0, -1.6, 0]); legs.push(piv);
  }
  kit.box(g, [2.8, 0.25, 1.8], 0x8a6a4a, [-1.2, 0.9, 0]);                     // cart bed
  for (const dz of [1.0, -1.0]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.15, 12), kit.mat(0x5a3a28)); w.rotation.x = Math.PI / 2; w.position.set(-1.2, 0.75, dz); g.add(w); }
  for (let i = 0; i < 4; i++) { const pot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), kit.mat(0xb5562d)); pot.position.set(-2.1 + i * 0.6, 1.35, (i % 2 - 0.5) * 0.6); g.add(pot); }
  kit.person(g, [-0.2, 1.0, 0], 0.9);
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.5 : 0)) * 0.35));
  return g;
}

export function motorbike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.8, 0.5, 0.35], color, [0, 0.55, 0]);
  for (const dx of [0.75, -0.75]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.32, 0); g.add(w); }
  kit.person(g, [-0.1, 0.7, 0], 0.85);
  return g;
}

// a villager carrying a clay pot on the head
export function potCarrier(kit, parent, pos, scale = 1) {
  const p = kit.person(parent, pos, scale);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), kit.mat(0xb5562d)); pot.position.y = 1.85; pot.castShadow = true; p.add(pot);
  p.userData.pot = pot; return p;
}

// Harshat Mata-style temple: stepped platform, sanctum, curved tower (shikhara)
export function temple(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const S = 0xc9a27a, S2 = 0xb98f68;
  kit.box(g, [26, 1.4, 26], S2, [0, 0, 0]);
  kit.box(g, [20, 1.4, 20], S, [0, 1.4, 0]);
  kit.box(g, [9, 6, 9], S, [0, 2.8, 0]);
  kit.box(g, [6, 4, 5], S2, [0, 2.8, 6.5]);                                    // porch (mandapa)
  for (const dx of [-2.5, 2.5]) kit.box(g, [0.6, 4, 0.6], S, [dx, 2.8, 9.0]);
  for (let i = 0; i < 6; i++) { const w = 8.6 - i * 1.25; kit.box(g, [w, 1.6, w], i % 2 ? S2 : S, [0, 8.8 + i * 1.6, 0]); }
  const am = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.7, 16), kit.mat(S2)); am.position.y = 18.7; am.castShadow = true; g.add(am);
  const pole = kit.box(g, [0.12, 3, 0.12], 0x5a3a28, [0, 19, 0]);
  const flag = kit.box(g, [1.6, 0.9, 0.05], 0xe8762e, [0.85, 21.1, 0], { unique: true }); flag.castShadow = false;
  g.userData.flag = flag;
  return g;
}

// rain: instanced streaks inside a box region, falling deterministically with t
export function rain(parent, n = 600) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), new THREE.MeshBasicMaterial({ color: 0xdfeefa, transparent: true, opacity: 0.75, fog: false }), n);
  m.frustumCulled = false; parent.add(m);
  const seeds = []; let s = 12345;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) seeds.push([r(), r(), r(), 0.8 + r() * 0.4]);
  const d = new THREE.Object3D();
  m.userData.set = (t, [cx, cz], R, y0, y1, on = 1) => {
    m.visible = on > 0.01; if (!m.visible) return;
    const cnt = Math.round(n * on);
    for (let i = 0; i < cnt; i++) {
      const [a, b, c, sp] = seeds[i], H = y1 - y0;
      d.position.set(cx + (a - 0.5) * 2 * R, y1 - (((c * H) + t * 26 * sp) % H), cz + (b - 0.5) * 2 * R);
      d.rotation.set(0, 0, 0.08); d.scale.set(1, 1, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.count = cnt; m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
