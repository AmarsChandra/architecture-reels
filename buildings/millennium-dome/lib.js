// Millennium Dome helpers: roof profile, polar coords, wedge panels, rods between points, HUD-placed overlays.
import * as THREE from 'three';

export const R = 182;            // roof radius (365 m across)
export const MR0 = 96, MR1 = 108, MH = 100;   // mast base radius, mast top radius, mast height
export const MAST_A = i => (i * 30 + 15) * Math.PI / 180;

// spherical cap of radius R and height h, y(0)=h, y(R)=0
export function cap(r, h, Rr = R) {
  const Rs = (Rr * Rr + h * h) / (2 * h);
  return Math.sqrt(Math.max(0, Rs * Rs - Math.min(r, Rr) ** 2)) - (Rs - h);
}
export const roofY = r => 10 + cap(r, 40);          // fabric roof: 10 m edge, 50 m peak
export const polar = (r, a, y = 0) => new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));

// wedge panel of a surface of revolution y = fy(r), between radii r0..r1 and angles a0..a1
export function wedgeGeo(r0, r1, a0, a1, fy, nr = 8, na = 3) {
  const pos = [], idx = [];
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) {
    const r = r0 + (r1 - r0) * i / nr, a = a0 + (a1 - a0) * j / na;
    pos.push(r * Math.cos(a), fy(r), r * Math.sin(a));
  }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) {
    const p = i * (na + 1) + j, q = p + na + 1;
    idx.push(p, p + 1, q, p + 1, q + 1, q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// cylinder mesh (unit height, unit radius) placed between A and B
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);
export function rodMesh(parent, material, radius) {
  const m = new THREE.Mesh(unitCyl, material); m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, A, B) {
  _d.subVectors(B, A); const len = _d.length();
  m.position.copy(A).add(B).multiplyScalar(0.5);
  if (len > 1e-4) m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / len));
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r);
}
const _o = new THREE.Object3D();
export function setInst(im, i, A, B, radius) {
  _d.subVectors(B, A); const len = _d.length();
  _o.position.copy(A).add(B).multiplyScalar(0.5);
  if (len > 1e-4) _o.quaternion.setFromUnitVectors(_up, _d.clone().multiplyScalar(1 / len));
  _o.scale.set(len > 1e-4 ? radius : 0, Math.max(1e-3, len), len > 1e-4 ? radius : 0);
  _o.updateMatrix(); im.setMatrixAt(i, _o.matrix);
}

// place an overlay sprite at a fixed screen position (ndc nx, ny) at distance d in front of the camera
const _v = new THREE.Vector3();
export function hud(sprite, camera, nx, ny, d = 30) {
  camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  _v.set(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
  sprite.position.copy(camera.position).addScaledVector(_v, d);
}

// little dome-builder truck
export function truck(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 2.6, 2.5], color, [3.2, 0.6, 0]);
  kit.box(g, [2.4, 1.0, 2.52], 0x2d3a46, [3.3, 2.0, 0]);
  kit.box(g, [7.5, 0.5, 2.5], 0x4a4f55, [-1.4, 0.7, 0]);
  for (const x of [3.2, -0.5, -3.6]) for (const z of [-1.1, 1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w);
  }
  return g;
}
