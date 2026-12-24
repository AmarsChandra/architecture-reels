// National Centre for the Performing Arts helpers: follow shots, hip roofs, ellipsoid shell panels, buses.
import * as THREE from 'three';

// follow shots: dir.follow(t0, (t,u) => ({pos, look}))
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

// Chinese hip roof (4-sided pyramid stretched to w x d), base at y
export function hipRoof(parent, kit, w, d, h, color, [x, y, z]) {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, kit.mat(color)); m.scale.set(w * 1.0, h, d * 1.0); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// traditional gate hall: red walls, columns, golden roof
export function gateHall(parent, kit, [x, z], w, d, baseH, hallH) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [w, baseH, d], 0xb8352b, [0, 0, 0]);
  kit.box(g, [w + 1, 0.8, d + 1], 0xe9e2d4, [0, baseH, 0]);
  for (let i = 0; i < 4; i++) kit.box(g, [w * 0.08, baseH * 0.6, 0.4], 0x6b1f19, [(i - 1.5) * w * 0.18, 0, d / 2 + 0.1]);
  const hw = w * 0.82, hd = d * 0.7;
  kit.box(g, [hw, hallH, hd], 0xc23b2f, [0, baseH + 0.8, 0]);
  for (let i = 0; i <= 10; i++) kit.box(g, [0.9, hallH, 0.9], 0x8e2a22, [-hw / 2 + i * hw / 10, baseH + 0.8, hd / 2 + 0.6]);
  hipRoof(g, kit, hw + 8, hd + 7, hallH * 0.9, 0xe7b53c, [0, baseH + 0.8 + hallH, 0]);
  return g;
}

export function bus(parent, kit, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [11, 3, 2.5], color, [0, 0.4, 0]);
  kit.box(g, [11.05, 1.0, 2.55], 0x2d3a46, [0, 1.9, 0]);
  for (const dx of [-3.8, 3.6]) for (const dz of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w);
  }
  return g;
}

// Ellipsoid half-shell (semi-axes A along x, B along z, height H)
export function ellPoint(A, B, H, th, ph) {
  return new THREE.Vector3(A * Math.cos(ph) * Math.cos(th), H * Math.sin(ph), B * Math.cos(ph) * Math.sin(th));
}
export function ellNormal(A, B, H, p) {
  return new THREE.Vector3(p.x / (A * A), p.y / (H * H), p.z / (B * B)).normalize();
}

// panel list over the shell: [{pos, basis matrix, w, h, th, ph, row}]
export function shellPanels(A, B, H, NA, NR, phMax) {
  const out = [];
  for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) {
    const th = (a + 0.5) / NA * Math.PI * 2, ph = (r + 0.5) / NR * phMax;
    const dth = Math.PI * 2 / NA, dph = phMax / NR;
    const p = ellPoint(A, B, H, th, ph);
    const n = ellNormal(A, B, H, p);
    const tx = ellPoint(A, B, H, th + 0.01, ph).sub(ellPoint(A, B, H, th - 0.01, ph)).normalize();
    const ty = new THREE.Vector3().crossVectors(n, tx).normalize();
    const w = ellPoint(A, B, H, th + dth / 2, ph).distanceTo(ellPoint(A, B, H, th - dth / 2, ph));
    const h = ellPoint(A, B, H, th, ph + dph / 2).distanceTo(ellPoint(A, B, H, th, ph - dph / 2));
    const basis = new THREE.Matrix4().makeBasis(tx, ty, n);
    out.push({ p, n, basis, w, h, th, ph, r, a });
  }
  return out;
}

// set instance matrix from panel + scale k + offset along vector
const _m = new THREE.Matrix4(), _s = new THREE.Matrix4();
export function setPanel(inst, i, pl, sx, sy, thick, off = null) {
  _m.copy(pl.basis); _s.makeScale(Math.max(1e-3, sx), Math.max(1e-3, sy), thick); _m.multiply(_s);
  const p = off ? pl.p.clone().add(off) : pl.p; _m.setPosition(p); inst.setMatrixAt(i, _m);
}
