// Ark Nova helpers: follow-camera shots, inflatable membrane shape, truck, tent, container, houses, textures.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// ---------------- the membrane ----------------
// Hall footprint ~36 m (x) by 30 m (z), 18 m tall. Shape = lumpy ellipsoid on the ground with two craters
// (top and back side) joined by a tube through the inside.
export const HALL = { cx: 0, cy: 7.5, cz: 0, rx: 18, ry: 10.5, rz: 15 };
export const DIMPLE_A = new THREE.Vector3(0.3, 0.62, 0.72).normalize();   // crater high on the front-right
export const DIMPLE_B = new THREE.Vector3(-0.78, 0.02, -0.62).normalize(); // crater on the back-left side
const lump = d => 1 + 0.07 * Math.sin(3 * Math.atan2(d.z, d.x) + 0.6) * (1 - d.y * d.y) + 0.05 * Math.sin(5 * d.y + 2 * d.x);
const gauss = (d, c, s) => { const a = Math.acos(Math.min(1, Math.max(-1, d.dot(c)))); return Math.exp(-(a / s) * (a / s)); };
// surface point for unit direction d. dimple 0..1 (craters), sag 0..1 (roof droops), wob = wobble offset
export function hallPoint(d, dimple = 1, sag = 0, wob = 0, out = new THREE.Vector3()) {
  let r = lump(d);
  r *= 1 - dimple * (0.66 * gauss(d, DIMPLE_A, 0.5) + 0.55 * gauss(d, DIMPLE_B, 0.4));
  let x = d.x * HALL.rx * r, y = HALL.cy + d.y * HALL.ry * r, z = d.z * HALL.rz * r;
  if (d.y > 0) y -= sag * 7.5 * Math.pow(d.y, 3) * (1 + wob);
  if (y < 0) { const k = 1 + Math.min(0.25, -y / 40); x *= k; z *= k; y = 0; }
  return out.set(HALL.cx + x, y, HALL.cz + z);
}
// flat sheet: spread out on the ground with wrinkles (t animates them)
export function flatPoint(d, t, wr = 1, out = new THREE.Vector3()) {
  const x = d.x * 21, z = d.z * 18;
  const y = 0.12 + (d.y > 0 ? 0.15 : 0) + wr * (0.55 * Math.sin(x * 0.6 + t * 2.2) * Math.cos(z * 0.5 - t * 1.6) + 0.3 * Math.sin(x * 1.4 - z * 1.1 + t * 3));
  return out.set(HALL.cx + x, Math.max(0.05, y), HALL.cz + z);
}

export function membrane(kit, parent) {
  const geo = new THREE.SphereGeometry(1, 64, 44);
  const P = geo.attributes.position, dirs = [];
  for (let i = 0; i < P.count; i++) dirs.push(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)).normalize());
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#f0e6f6' : '#ffffff'; g.fillRect(i * 512 / 24, 0, 512 / 24, 256); }
  g.fillStyle = '#8f7fa6'; for (let i = 0; i < 24; i++) g.fillRect(i * 512 / 24, 0, 2, 256);
  for (let j = 1; j < 6; j++) g.fillRect(0, j * 256 / 6, 512, 1);
  const seam = new THREE.CanvasTexture(c); seam.colorSpace = THREE.SRGBColorSpace; seam.anisotropy = 4;
  const matOut = new THREE.MeshStandardMaterial({ map: seam, color: 0x8a45c4, roughness: 0.42, metalness: 0.05, flatShading: true, side: THREE.DoubleSide, transparent: false, opacity: 1, clippingPlanes: [] });
  const mesh = new THREE.Mesh(geo, matOut); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  const v = new THREE.Vector3(), f = new THREE.Vector3();
  let lastKey = '';
  // inflate 0..1 (flat -> full), dimple 0..1, sag 0..1, wob, wrinkle time t, pack 0..1 (shrinks to a bundle at packAt)
  mesh.userData.set = ({ inflate = 1, dimple = 1, sag = 0, wob = 0, t = 0, pack = 0, packAt = [0, 0, 0] }) => {
    const key = [inflate, dimple, sag, wob, inflate < 1 ? t : 0, pack].map(x => x.toFixed(3)).join(',');
    if (key === lastKey) return; lastKey = key;
    const k = inflate, ov = Math.sin(k * Math.PI) * 0.12;
    for (let i = 0; i < P.count; i++) {
      const d = dirs[i];
      hallPoint(d, dimple, sag, wob, v);
      if (k < 1) { flatPoint(d, t, 1 - k * 0.7, f); v.lerp(f, 1 - k); v.y += ov * Math.sin(d.x * 7 + t * 4) * (1 - k) * 4; }
      if (pack > 0) { v.x = v.x + (packAt[0] - v.x) * pack; v.y = v.y + (packAt[1] - v.y) * pack; v.z = v.z + (packAt[2] - v.z) * pack; }
      P.setXYZ(i, v.x, v.y, v.z);
    }
    P.needsUpdate = true; geo.computeBoundingSphere();
  };
  return mesh;
}
// world point on the full hall surface for a unit direction
export const surf = (d, dimple = 1) => hallPoint(d.clone().normalize(), dimple);

// tube joining the two craters (dark inside)
export function tube(kit, parent) {
  const a = hallPoint(DIMPLE_A, 1), b = hallPoint(DIMPLE_B, 1);
  const mid = a.clone().lerp(b, 0.5); mid.y += 1.5;
  const curve = new THREE.CatmullRomCurve3([a.clone().addScaledVector(DIMPLE_A, 1.2), mid, b.clone().addScaledVector(DIMPLE_B, 1.2)]);
  const geo = new THREE.TubeGeometry(curve, 40, 3.2, 20, false);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6a2f9c, roughness: 0.5, flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: 1 }));
  m.castShadow = true; parent.add(m);
  const capMat = kit.mat(0x2a1240, { unique: true });
  for (const [p, d] of [[a, DIMPLE_A], [b, DIMPLE_B]]) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(2.7, 20), capMat); c.position.copy(p).addScaledVector(d, 0.4);
    c.lookAt(p.clone().addScaledVector(d, 5)); m.add(c);
  }
  m.userData.curve = curve;
  return m;
}

// ---------------- truck (~12 m), faces +x ----------------
export function truck(kit, parent, color = 0xf4f2ec) {
  const g = new THREE.Group();
  kit.box(g, [12, 0.5, 2.5], 0x2b2f33, [0, 0.75, 0]);
  const cab = new THREE.Group(); g.add(cab);
  kit.box(cab, [2.6, 2.6, 2.5], color, [4.6, 1.0, 0]);
  kit.box(cab, [0.1, 1.1, 2.1], 0x2d3a46, [5.92, 2.3, 0]);
  kit.box(cab, [1.8, 0.9, 2.52], 0x2d3a46, [4.5, 2.4, 0]);
  kit.box(cab, [0.3, 0.4, 2.3], 0xffe9a0, [5.95, 1.3, 0]);
  const bed = new THREE.Group(); g.add(bed);
  kit.box(bed, [8.4, 0.35, 2.5], 0x4a5058, [-1.6, 1.0, 0]);
  for (const x of [4.6, 0.2, -1.6, -4.4]) for (const z of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); w.castShadow = true; g.add(w);
  }
  g.userData.bed = bed; g.userData.cab = cab;
  parent.add(g); return g;
}

// ---------------- striped circus tent (r ~ 14 m) ----------------
export function tent(kit, parent) {
  const g = new THREE.Group(), panels = [];
  const N = 18, R = 14, H = 7;
  for (let i = 0; i < N; i++) {
    const a = (i + 0.5) / N * Math.PI * 2, w = 2 * R * Math.sin(Math.PI / N) + 0.05;
    const piv = new THREE.Group(); piv.position.set(Math.cos(a) * R, H, Math.sin(a) * R); piv.rotation.y = -a + Math.PI / 2; g.add(piv);
    const p = kit.box(piv, [w, H, 0.15], i % 2 ? 0xf4f1ea : 0xe8402f, [0, -H, 0]);
    panels.push(piv);
  }
  const roofGeo = new THREE.ConeGeometry(R + 1, 7, N, 1, true);
  const roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0xe8402f, roughness: 0.8, flatShading: true, side: THREE.DoubleSide }));
  roof.position.y = H + 3.5; roof.castShadow = true; g.add(roof);
  for (let k = 0; k < N / 2; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(R + 1.05, 7, 2, 1, true, 0, Math.PI * 2 / N), kit.mat(0xf4f1ea)); s.rotation.y = k * Math.PI * 4 / N; s.position.y = H + 3.5; g.add(s); }
  kit.box(g, [0.5, H + 9, 0.5], 0x8a6a4a, [0, 0, 0]);
  const flag = kit.box(g, [2.2, 1.2, 0.08], 0xffd84a, [1.2, H + 8.2, 0]);
  g.userData = { panels, flag };
  parent.add(g); return g;
}

// shipping container 12.2 x 2.6 x 2.4, ribbed
export function container(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [12.2, 2.6, 2.44], color, [0, 0, 0]);
  const dark = new THREE.Color(color).multiplyScalar(0.72).getHex();
  for (let x = -5.6; x <= 5.6; x += 0.8) kit.box(g, [0.18, 2.4, 2.54], dark, [x, 0.1, 0]);
  kit.box(g, [12.3, 0.18, 2.5], dark, [0, 2.5, 0]);
  parent.add(g); return g;
}

// Japanese-style house: walls + gabled roof (prism)
export function house(kit, parent, [x, z], w, d, h, rotY, wall, roof) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  kit.box(g, [w, h, d], wall, [0, 0, 0]);
  const pr = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 1, 3), new THREE.MeshStandardMaterial({ color: roof, roughness: 0.85, flatShading: true }));
  pr.rotation.z = Math.PI / 2; pr.rotation.x = Math.PI / 2; pr.scale.set(1, 1, 0.55); pr.position.set(0, h + d * 0.17, 0); pr.castShadow = true; pr.receiveShadow = true; g.add(pr);
  for (let k = -1; k <= 1; k += 2) kit.box(g, [w * 0.22, h * 0.35, 0.1], 0x5c7890, [k * w * 0.25, h * 0.35, d / 2 + 0.02]);
  parent.add(g); return g;
}

// asphalt with parking bays
export function asphaltTexture(lines = true) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#7d8086'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#72757b' : '#8a8d93'; g.fillRect((i * 97) % 256, (i * 57 + (i >> 3)) % 256, 3, 3); }
  if (lines) { g.fillStyle = '#f4f1ea'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 5, 110); g.fillRect(0, 108, 256, 5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function paverTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const sh = ['#d9cdb5', '#cfc2a8', '#e2d7c1', '#c8baa0'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = sh[(i * 5 + j * 3) % 4]; g.fillRect(i * 16 + (j % 2) * 8, j * 16, 15, 15); g.fillRect(i * 16 + (j % 2) * 8 - 128, j * 16, 15, 15); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// membrane seam texture is not needed: flat shading gives the facets
