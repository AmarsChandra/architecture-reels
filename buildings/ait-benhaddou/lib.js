// Aït Benhaddou helpers: terrain height field, palms, camels/horses, tapering towers, HUD labels, follow shots.
import * as THREE from 'three';

// ---------- layout (metres). Hill centred at the origin, river (Ounila) to +z, mountains to -z.
export const RIV = { z0: 82, z1: 112, w0: 93, w1: 98 };        // dry riverbed and the seasonal stream inside it
export const HILL = { h: 32, s: 40, k: 1.15 };
export const SITE_A = [-118, 0, 50];                              // rammed-earth building site
export const SITE_B = [118, 0, 50];                               // demo house (heat, windows, rain, plaster, Gus)

const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function H(x, z) {
  const r2 = x * x + (z * HILL.k) * (z * HILL.k);
  let h = HILL.h * Math.exp(-r2 / (2 * HILL.s * HILL.s));
  h += 18 * Math.exp(-((z + 150) ** 2) / (2 * 45 * 45)) * (0.7 + 0.3 * Math.sin(x / 37));      // ridge behind
  h += 0.5 * Math.sin(x * 0.11 + z * 0.07) + 0.35 * Math.sin(x * 0.23 - z * 0.19);             // desert ripples
  const bed = sstep(RIV.z0 - 6, RIV.z0, z) * (1 - sstep(RIV.z1, RIV.z1 + 6, z));
  h = h * (1 - bed) - 1.2 * bed;
  return h;
}

export function terrain(parent, size = 1400, seg = 200) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [];
  const cBed = new THREE.Color(0xcdbb9c), cSand = new THREE.Color(0xe2bf8e), cHill = new THREE.Color(0xc08a5a), cRock = new THREE.Color(0xa87452);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
    const bed = z > RIV.z0 - 3 && z < RIV.z1 + 3;
    const c = bed ? cBed.clone() : cSand.clone().lerp(cHill, Math.min(1, Math.max(0, (y - 1.5) / 12))).lerp(cRock, Math.min(1, Math.max(0, (y - 14) / 20)) * 0.6);
    const n = 0.94 + 0.06 * Math.sin(i * 12.9898);
    col.push(c.r * n, c.g * n, c.b * n);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; parent.add(m); return m;
}

// square tower with tapering (battered) walls: CylinderGeometry with 4 sides turned 45°
export function taperGeo(wBot, wTop, h) {
  const g = new THREE.CylinderGeometry(wTop / Math.SQRT2, wBot / Math.SQRT2, h, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, h / 2, 0);
  g.computeVertexNormals(); return g;
}

// date palm (~8-11 m); returns group with userData.sway(t)
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const trunkM = kit.mat(0x8a6a48), frondM = kit.mat(0x5d8f3c), frond2 = kit.mat(0x4c7c32);
  const lean = 0.06 + 0.06 * Math.sin(seed * 3.1), dir = seed * 2.4;
  let top = new THREE.Vector3(0, 0, 0);
  for (let k = 0; k < 3; k++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.26 - k * 0.03, 0.34 - k * 0.03, 3.1, 6), trunkM);
    const off = new THREE.Vector3(Math.cos(dir) * lean * 3.1 * (k + 0.5), 3.1 * (k + 0.5), Math.sin(dir) * lean * 3.1 * (k + 0.5));
    seg.position.copy(off); seg.rotation.z = -Math.cos(dir) * lean; seg.rotation.x = Math.sin(dir) * lean; seg.castShadow = true; g.add(seg);
  }
  top.set(Math.cos(dir) * lean * 9.3, 9.2, Math.sin(dir) * lean * 9.3);
  const crown = new THREE.Group(); crown.position.copy(top); g.add(crown);
  for (let k = 0; k < 9; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 9 * Math.PI * 2 + seed; crown.add(piv);
    const arm = new THREE.Group(); arm.rotation.z = -0.35 - (k % 3) * 0.18; piv.add(arm);
    const f = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.07, 0.8), k % 2 ? frondM : frond2); f.position.x = 1.8; f.castShadow = true; arm.add(f);
  }
  const dates = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), kit.mat(0xb5652e)); dates.position.set(0, -0.5, 0); crown.add(dates);
  g.userData.sway = t => { crown.rotation.z = Math.sin(t * 1.3 + seed) * 0.05; crown.rotation.x = Math.cos(t * 1.1 + seed) * 0.04; };
  return g;
}

// camel (hump) or horse (no hump). Faces +x. userData.walk(t, speed)
export function beast(kit, parent, { horse = false, color = 0xc9a173, pack = null } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color), legH = horse ? 1.3 : 1.7, bodyY = legH + 0.45;
  kit.box(g, [horse ? 1.9 : 2.2, 0.9, 0.8], color, [0, bodyY - 0.45, 0]);
  if (!horse) { const hump = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), m); hump.scale.set(1.2, 0.9, 0.9); hump.position.set(-0.1, bodyY + 0.45, 0); hump.castShadow = true; g.add(hump); }
  const neck = kit.box(g, [0.35, horse ? 1.0 : 1.3, 0.35], color, [0, 0, 0], { center: true });
  neck.position.set(horse ? 1.05 : 1.2, bodyY + (horse ? 0.45 : 0.4), 0); neck.rotation.z = horse ? -0.6 : -0.35;
  kit.box(g, [horse ? 0.8 : 0.7, 0.35, 0.34], color, [horse ? 1.55 : 1.55, bodyY + (horse ? 0.75 : 0.95), 0]);
  const legs = [];
  for (const [dx, dz] of [[0.8, 0.25], [0.8, -0.25], [-0.8, 0.25], [-0.8, -0.25]]) {
    const piv = new THREE.Group(); piv.position.set(dx, legH, dz); g.add(piv);
    const l = kit.box(piv, [0.2, legH, 0.2], color, [0, -legH, 0]); legs.push(piv);
  }
  if (pack) { kit.box(g, [0.9, 0.6, 1.2], pack, [-0.15, bodyY + 0.05, 0]); }
  if (horse) { const r = kit.person(g, [-0.1, bodyY, 0], 1); r.userData.rider = true; kit.box(g, [0.5, 0.15, 0.9], 0x7a2d2d, [-0.1, bodyY, 0]); }
  g.userData.walk = (t, sp = 1) => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 5 * sp + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45));
  return g;
}

// ---------- HUD labels: sprites placed in screen space (nx, ny in -1..1), sized as a fraction of frame height ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(cam, s, nx, ny, hFrac, k = 1, d = 12) {
  cam.updateMatrixWorld();
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(_f);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, nx * half).addScaledVector(_u, ny * half);
  const b = s.userData.hudBase || (s.userData.hudBase = s.scale.clone());
  const hh = hFrac * 2 * half * Math.max(0.001, k);
  s.scale.set(b.x / b.y * hh, hh, 1);
  s.visible = k > 0.001;
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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
