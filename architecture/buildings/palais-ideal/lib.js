// Palais Idéal helpers: follow shots + camera-locked HUD + aimAt (adapted from the eltz-castle project),
// instanced boxes/spheres, simple walking figures, a horse and cart, and canvas textures (pebble stone, grass, fields).
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays).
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

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the HORIZONTAL half-frame (+oy = up)
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// look target so that `target` lands at (ox, oy) in horizontal-half units when seen from `pos` (fov 50)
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

// position along a polyline (array of [x,y,z]) at fraction f; returns [x,y,z,heading]
export function along(pts, f) {
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); L.push(d); tot += d; }
  let d = Math.min(Math.max(f, 0), 1) * tot;
  for (let i = 0; i < L.length; i++) {
    if (d <= L[i] || i === L.length - 1) { const k = L[i] ? Math.min(1, d / L[i]) : 0; const a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, Math.atan2(b[2] - a[2], b[0] - a[0])]; }
    d -= L[i];
  }
  return pts[pts.length - 1];
}

// ---------- canvas textures ----------
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4; return t;
}
// pebble-and-mortar stone, the palace's look
export function stoneTex(rnd, rep = [1, 1], base = '#bba57c') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const C = ['#a58c63', '#d6c59c', '#8c785a', '#e3d6b4', '#9e8f78', '#c9a874', '#b7b0a0'];
    for (let n = 0; n < 900; n++) {
      const x = rnd() * w, y = rnd() * h, r = 5 + rnd() * 16;
      g.fillStyle = C[n % C.length]; g.strokeStyle = 'rgba(60,45,30,0.55)'; g.lineWidth = 2;
      for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * (0.6 + rnd() * 0.3), rnd() * 3, 0, 6.283); g.fill(); g.stroke(); }
    }
  }, rep);
}
export function grassTex(rnd, rep) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8fbf62'; g.fillRect(0, 0, w, h);
    const C = ['#7aad52', '#a6cf74', '#6f9e48', '#b8d884', '#86b85c'];
    for (let n = 0; n < 2600; n++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = C[n % 5]; g.fillRect(x, y, 3 + rnd() * 10, 3 + rnd() * 10); }
    for (let n = 0; n < 160; n++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = ['#f6f0d0', '#f2c94c', '#e86a8a', '#ffffff'][n % 4]; g.fillRect(x, y, 4, 4); }
  }, rep);
}
export function fieldTex(colA, colB, rep) {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = colA; g.fillRect(0, 0, w, h); g.fillStyle = colB; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 14); }, rep);
}
export function gravelTex(rnd, rep) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#cdb78f'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1400; n++) { g.fillStyle = ['#b49c72', '#e0cfa8', '#a38a62', '#efe2c2'][n % 4]; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 2 + rnd() * 5); }
  }, rep);
}

// ---------- people ----------
// walking figure, faces +X. hat: 'kepi' | 'top' | 'cap' | 'none'. userData.walk(t, on), userData.arms, userData.body
export function walker(kit, parent, [x, y, z] = [0, 0, 0], { jacket = 0x3d4a6b, pants = 0x2a2a2a, skin = 0xd9a77a, hat = 'cap', hatC = 0x2b2622, satchel = false, tache = false, skirt = false } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.18, 0.78, 0.18], pants, [0, -0.78, 0]); kit.box(piv, [0.3, 0.1, 0.2], 0x2a1e14, [0.05, -0.8, 0]); legs.push(piv); }
  if (skirt) kit.box(body, [0.5, 0.55, 0.55], jacket, [0, 0.4, 0]);
  kit.box(body, [0.42, 0.62, 0.5], jacket, [0, 0.76, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(skin)); head.position.y = 1.52; head.castShadow = true; body.add(head);
  if (tache) kit.box(body, [0.06, 0.05, 0.22], 0x3a2a1e, [0.17, 1.44, 0]);
  if (hat === 'kepi') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.18, 12), kit.mat(hatC)); h.position.y = 1.7; body.add(h); kit.box(body, [0.16, 0.03, 0.26], 0x1a1a1a, [0.15, 1.6, 0]); }
  else if (hat === 'top') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.36, 12), kit.mat(hatC)); h.position.y = 1.82; body.add(h); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 12), kit.mat(hatC)); b.position.y = 1.65; body.add(b); }
  else if (hat === 'cap') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.1, 12), kit.mat(hatC)); h.position.y = 1.67; body.add(h); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.3, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.55, 0.14], jacket, [0, -0.55, 0]); arms.push(piv); }
  if (satchel) { kit.box(body, [0.36, 0.3, 0.12], 0x7a4a24, [0, 0.55, 0.3]); kit.box(body, [0.06, 0.62, 0.04], 0x5a3418, [0.08, 0.78, 0.27]).rotation.x = 0.5; }
  for (const m of g.children) m.castShadow = true;
  g.userData = { legs, arms, body, head,
    walk(t, on = true, speed = 9) { const a = on ? Math.sin(t * speed) * 0.55 : 0; legs[0].rotation.z = a; legs[1].rotation.z = -a; arms[0].rotation.z = -a * 0.8; arms[1].rotation.z = a * 0.8; body.position.y = on ? Math.abs(Math.sin(t * speed)) * 0.05 : 0; } };
  return g;
}

// horse and cart, faces +X. userData.trot(t, on)
export function horseCart(kit, parent, [x, y, z] = [0, 0, 0], { horseC = 0x7a4f2e, cartC = 0x8a6a42 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const horse = new THREE.Group(); horse.position.x = 1.6; g.add(horse);
  kit.box(horse, [1.7, 0.75, 0.6], horseC, [0, 1.0, 0]);
  const neck = kit.box(horse, [0.35, 0.9, 0.34], horseC, [0.85, 1.4, 0], { center: true }); neck.rotation.z = -0.6;
  kit.box(horse, [0.6, 0.3, 0.3], horseC, [1.25, 1.75, 0], { center: true });
  kit.box(horse, [0.3, 0.5, 0.12], 0x3a2616, [0.6, 1.55, 0], { center: true }).rotation.z = -0.6;
  const legs = [];
  for (const [lx, lz] of [[0.65, 0.2], [0.65, -0.2], [-0.65, 0.2], [-0.65, -0.2]]) { const piv = new THREE.Group(); piv.position.set(lx, 1.0, lz); horse.add(piv); kit.box(piv, [0.14, 1.0, 0.14], horseC, [0, -1.0, 0]); legs.push(piv); }
  const cart = new THREE.Group(); cart.position.x = -1.2; g.add(cart);
  kit.box(cart, [2.4, 0.5, 1.5], cartC, [0, 0.75, 0]);
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 12), kit.mat(0x4a3420)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.55, 0.82 * s); w.castShadow = true; cart.add(w); }
  for (const s of [1, -1]) kit.rod(g, [-0.1, 0.95, 0.45 * s], [1.1, 1.0, 0.3 * s], 0.04, 0x5a4024);
  g.userData = { cart, horse, legs, trot(t, on = true) { legs.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 10 + (i % 3 ? Math.PI : 0)) * 0.45 : 0)); horse.position.y = on ? Math.abs(Math.sin(t * 10)) * 0.05 : 0; } };
  return g;
}
