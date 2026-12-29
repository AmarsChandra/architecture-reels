// Ulugh Beg Observatory helpers. withFollow / liveLabel / placeHud follow the pattern of
// sao-paulo-museum-of-art/lib.js (copied, not imported); the hill heightfield, arc geometry,
// Samarkand props (houses, poplars, stalls, domes, pigeon loft) are new.
import * as THREE from 'three';

// ---------- geometry constants (metres). North = -z ----------
export const HH = 16;                 // hilltop height above the city
export const R = 40;                  // arc radius
export const CZ = 10;                 // z of the arc's lowest point (and of its centre)
export const CY = HH + 29;            // y of the arc centre (lowest point = HH - 11)
export const AMAX = THREE.MathUtils.degToRad(55);
export const BZ = -6;                 // building centre z
export const BR = 23;                 // building radius (46 m across)
export const TW = 1.6;                // trench half width
export const TZS = 11.5, TZN = -17.5; // trench south / north ends
// arc point (centre-relative or world) at angle a (0 = lowest point, grows to the north)
export const arcLocal = (a, r = R) => new THREE.Vector3(0, -r * Math.cos(a), -r * Math.sin(a));
export const arcWorld = (a, r = R) => new THREE.Vector3(0, CY - r * Math.cos(a), CZ - r * Math.sin(a));
export function trenchFloor(z) {
  if (z > CZ) return HH - 11.8;
  const a = Math.asin(Math.min(1, (CZ - z) / R));
  return Math.min(HH, CY - R * Math.cos(a) - 0.8);
}
const smooth = k => k * k * (3 - 2 * k);
export function hillH(x, z) {
  const r = Math.hypot(x, z - BZ);
  let h = r < 50 ? HH : r < 115 ? HH * (1 - smooth((r - 50) / 65)) : 0;
  if (r > 53 && r < 112) h += 0.9 * Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.11) + 0.5 * Math.sin(x * 0.31 - z * 0.27);
  return Math.max(0, h);
}

// ---------- hill as a low-poly heightfield with the trench slot cut in ----------
export function hillMesh(open = true) {
  const xs = [], zs = [];
  for (let x = -130; x <= 130; x += 5) if (Math.abs(x) > 4) xs.push(x);
  xs.push(-TW - 0.05, -TW, 0, TW, TW + 0.05, -3, 3);
  for (let z = -136; z <= 124; z += 5) if (z < TZN - 2 || z > TZS + 2) zs.push(z);
  for (let z = TZN - 1.5; z <= TZS + 1.5; z += 1) zs.push(z);
  zs.push(TZS, TZS + 0.05, TZN, TZN - 0.05);
  xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
  const inT = (x, z) => open && Math.abs(x) <= TW + 1e-6 && z >= TZN - 1e-6 && z <= TZS + 1e-6;
  const H = (x, z) => (inT(x, z) ? trenchFloor(z) : hillH(x, z));
  const pos = [], col = [], c = new THREE.Color();
  const P = (x, z) => [x, H(x, z), z];
  const tri = (a, b, d) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = new THREE.Vector3(...d);
    const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
    const my = (a[1] + b[1] + d[1]) / 3, mx = (a[0] + b[0] + d[0]) / 3, mz = (a[2] + b[2] + d[2]) / 3;
    const steep = Math.abs(n.y) < 0.5, jitter = (Math.sin(mx * 12.9898 + mz * 78.233) * 43758.5453) % 1;
    if (steep) c.set(0x9c8264); else if (my > HH - 0.2 && Math.hypot(mx, mz - BZ) < 50) c.set(0xdcc79e); else if (my < HH - 1 && Math.abs(mx) < TW + 0.1) c.set(0xb39a74); else c.set(0xc9b07a);
    c.offsetHSL(0, 0, (jitter - 0.5) * 0.04);
    for (const p of [a, b, d]) { pos.push(...p); col.push(c.r, c.g, c.b); }
  };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const p00 = P(xs[i], zs[j]), p10 = P(xs[i + 1], zs[j]), p01 = P(xs[i], zs[j + 1]), p11 = P(xs[i + 1], zs[j + 1]);
    tri(p00, p01, p10); tri(p10, p01, p11);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?: rotY, q?: Quaternion} ----------
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); if (o.q) d.quaternion.copy(o.q); else d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced arbitrary geometry
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- follow shots + post-camera hooks ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// ---------- text sprite whose text can change (counters); text must fit maxChars ----------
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
    if (text.length > maxChars) console.error(`liveLabel overflow: "${text}" > ${maxChars}`);
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy in logical
// units where +-1.78 is the top/bottom edge of the 9:16 frame. frac = height as a fraction of frame width ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- people with coloured clothes ----------
export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  p.children[0].material = kit.mat(color);
  return p;
}
// skull cap / hat
export function hat(kit, p, color) {
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 8), kit.mat(color)); h.position.y = 1.66; p.add(h); return h;
}

// ---------- the Gus head pivot (head, beak, eyes swing together) ----------
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}

// ---------- Samarkand props ----------
export const HOUSE = [0xe2cba4, 0xd9bd92, 0xead7b4, 0xcfae84, 0xe6c9a0, 0xd4b48c];
export function poplarList(list, x, z, s = 1) { list.push({ p: [x, 0, z], s: [s, s, s] }); }
export function poplars(kit, parent, list) {
  const trunk = new THREE.CylinderGeometry(0.18, 0.28, 2.4, 6); trunk.translate(0, 1.2, 0);
  const crown = new THREE.ConeGeometry(1.25, 9, 7); crown.translate(0, 6.6, 0);
  instGeo(parent, trunk, kit.mat(0x8a6a4a), list);
  instGeo(parent, crown, kit.mat(0x5f9a4c), list);
}
export function dome(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [16, 12, 16], 0xd8c09a, [0, 0, 0]);
  for (const dx of [-5, 0, 5]) kit.box(g, [3, 7, 0.4], 0x2f6fb3, [dx, 2, 8]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 5, 16), kit.mat(0x3a86c8)); drum.position.y = 14.5; drum.castShadow = true; g.add(drum);
  const dm = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x2cb5c0, { roughness: 0.5 })); dm.position.y = 17; dm.scale.y = 1.35; dm.castShadow = true; g.add(dm);
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; const r = kit.box(g, [0.25, 7.6, 0.25], 0x1f8a96, [Math.cos(a) * 5.2, 17, Math.sin(a) * 5.2]); r.rotation.z = Math.cos(a) * 0.5; r.rotation.x = -Math.sin(a) * 0.5; }
  return g;
}
export function stall(kit, parent, x, z, color, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  for (const [dx, dz] of [[1.3, 0.9], [-1.3, 0.9], [1.3, -0.9], [-1.3, -0.9]]) kit.box(g, [0.1, 2.3, 0.1], 0x6b4d33, [dx, 0, dz]);
  const aw = kit.box(g, [3.0, 0.15, 2.2], color, [0, 2.3, 0]); aw.rotation.x = 0.12;
  kit.box(g, [2.6, 0.9, 1.2], 0x8a6a4a, [0, 0, 0.2]);
  const fr = [0xe86a3c, 0xf2c14e, 0x7fbf4d, 0xd84a5a];
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), kit.mat(fr[k % 4])); m.position.set(-1 + (k % 3) * 1.0, 1.05, -0.1 + Math.floor(k / 3) * 0.5); g.add(m); }
  return g;
}
export function pigeonLoft(kit, parent, [x, y, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  for (const [dx, dz] of [[1.6, 1.1], [-1.6, 1.1], [1.6, -1.1], [-1.6, -1.1]]) kit.box(g, [0.2, 1.6, 0.2], 0x6b4d33, [dx, 0, dz]);
  kit.box(g, [4, 2.4, 2.6], 0xf4ecd8, [0, 1.6, 0]);
  for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) kit.box(g, [0.6, 0.5, 0.1], 0x2a2a2a, [-1.2 + k * 1.2, 2.0 + j * 0.9, 1.31]);
  const r1 = kit.box(g, [4.4, 0.2, 1.7], 0x3f7fd6, [0, 3.9, 0.65]); r1.rotation.x = 0.45;
  const r2 = kit.box(g, [4.4, 0.2, 1.7], 0x3f7fd6, [0, 3.9, -0.65]); r2.rotation.x = -0.45;
  return g;
}
