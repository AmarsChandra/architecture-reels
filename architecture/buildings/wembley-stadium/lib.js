// Wembley Stadium helpers: bowl geometry (superellipse plan), the lattice arch, follow-camera shots,
// HUD-placed overlays, rods between moving points, a bus and a strand jack.
import * as THREE from 'three';

// ---------- bowl plan: superellipse rings, s = 0 at the pitch edge, s = 1 at the outer wall ----------
export const BOWL = { a0: 56, b0: 38, a1: 100, b1: 86, roofIn: 0.4, roofH: 52, roofOutH: 56 };
export function bowlPt(s, th, y = 0) {
  const a = BOWL.a0 + (BOWL.a1 - BOWL.a0) * s, b = BOWL.b0 + (BOWL.b1 - BOWL.b0) * s;
  const c = Math.cos(th), si = Math.sin(th);
  return new THREE.Vector3(a * Math.sign(c) * Math.sqrt(Math.abs(c)), y, b * Math.sign(si) * Math.sqrt(Math.abs(si)));
}
// three tiers of seating, height of the seat surface at s
export function seatY(s) {
  if (s < 0.33) return 1 + s / 0.33 * 13;
  if (s < 0.66) return 18 + (s - 0.33) / 0.33 * 13;
  return 35 + (s - 0.66) / 0.34 * 13;
}
// roof surface height at s (s >= roofIn)
export const roofY = s => BOWL.roofH + (s - BOWL.roofIn) / (1.04 - BOWL.roofIn) * (BOWL.roofOutH - BOWL.roofH);

// ---------- the arch (local frame: span along x, rises along +y, pivot about the x axis through the feet) ----------
export const ARCH = { L: 157.5, H: 133 / Math.cos(22 * Math.PI / 180), R: 3.7, lean: -22 * Math.PI / 180 };
export const archLocal = u => new THREE.Vector3(u * ARCH.L, ARCH.H * (1 - u * u), 0);
export const archTan = u => new THREE.Vector3(ARCH.L, -2 * ARCH.H * u, 0).normalize();
// world position of arch point u (and optional offset in its local frame) for a pivot angle
export function archWorld(u, ang = ARCH.lean, off = null) {
  const p = archLocal(u); if (off) p.add(off);
  return p.applyAxisAngle(new THREE.Vector3(1, 0, 0), ang);
}

// builds rings + spiralling chords. Chords are split in two halves (foot -> crown) so they can "grow".
export function buildArch(THREE_, kit, parent, { rings = 41, chords = 6, color = 0xf1f1ee } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const ringGeo = new THREE.TorusGeometry(ARCH.R, 0.32, 6, 18);
  const ringMeshes = [];
  for (let i = 0; i < rings; i++) {
    const u = -0.985 + 1.97 * i / (rings - 1);
    const m = new THREE.Mesh(ringGeo, kit.mat(color, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 }));
    m.position.copy(archLocal(u)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), archTan(u));
    m.castShadow = true; m.userData.u = u; g.add(m); ringMeshes.push(m);
  }
  const chordMat = kit.mat(color, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 });
  const halves = [];
  for (const side of [-1, 1]) for (let k = 0; k < chords; k++) {
    const pts = [];
    for (let n = 0; n <= 120; n++) {
      const u = side * (1 - n / 120 * 1.0);
      const t = archTan(u), nrm = new THREE.Vector3(-t.y, t.x, 0), b = new THREE.Vector3(0, 0, 1);
      const ph = k / chords * Math.PI * 2 + u * 14;
      pts.push(archLocal(u).addScaledVector(nrm, Math.cos(ph) * ARCH.R).addScaledVector(b, Math.sin(ph) * ARCH.R));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.28, 5, false);
    const m = new THREE.Mesh(geo, chordMat); m.castShadow = true; g.add(m); halves.push(m);
  }
  // concrete feet
  for (const s of [-1, 1]) kit.box(g, [14, 6, 14], 0xcfc8bc, [s * ARCH.L, -1, 0]);
  const grow = k => {                // k 0..1: rings and chords appear from the feet up to the crown
    ringMeshes.forEach(m => (m.visible = 1 - Math.abs(m.userData.u) <= k * 1.001 + 0.015));
    halves.forEach(m => { const n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(n * k / 3) * 3); m.visible = k > 0.001; });
  };
  return { group: g, rings: ringMeshes, chordMat, grow };
}

// ---------- camera: shots with fn(t, u) -> {pos, look} ----------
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

// place an overlay sprite at a fixed screen position (ndc nx, ny) at distance d in front of the camera
const _v = new THREE.Vector3();
export function hud(sprite, camera, nx, ny, d = 30) {
  camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  _v.set(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
  sprite.position.copy(camera.position).addScaledVector(_v, d);
}

// unit cylinder placed between two moving points
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);
export function rodMesh(parent, material, radius) { const m = new THREE.Mesh(unitCyl, material); m.userData.r = radius; parent.add(m); return m; }
export function setRod(m, A, B) {
  _d.subVectors(B, A); const len = _d.length();
  m.position.copy(A).add(B).multiplyScalar(0.5);
  if (len > 1e-4) m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / len));
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r);
}

// double-decker bus (~11 m), faces +x, plain colours
export function bus(kit, parent, color = 0xd8453b) {
  const g = new THREE.Group();
  kit.box(g, [11, 4.0, 2.5], color, [0, 0.4, 0]);
  kit.box(g, [11.05, 0.8, 2.55], 0x2d3a46, [0, 1.4, 0]);
  kit.box(g, [11.05, 0.8, 2.55], 0x2d3a46, [0, 3.2, 0]);
  for (const x of [3.6, -3.4]) for (const z of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w);
  }
  parent.add(g); return g;
}

// strand jack on a frame (yellow), returns group; the cable leaves from (0, 6, 0)
export function jack(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [9, 1, 9], 0x6f757b, [0, 0, 0]);
  for (const a of [-3.5, 3.5]) for (const b of [-3.5, 3.5]) kit.box(g, [0.8, 5, 0.8], 0x8e959c, [a, 1, b]);
  kit.box(g, [6, 3.2, 4], 0xf2b632, [0, 5, 0]);
  kit.box(g, [2.2, 1.6, 2.2], 0x3a3f47, [0, 8.2, 0]);
  return g;
}
