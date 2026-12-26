// Segovia Aqueduct helpers: terrain profile, instanced parts with per-instance colour + growth, houses,
// flowing-water texture, screen-anchored labels and a Director that also takes path shots.
import * as THREE from 'three';

// ---------- layout (metres). Aqueduct runs along +x at z = 0, water flows toward +x (the town).
export const PITCH = 4.5;                 // arch spacing
export const ARC_X0 = -640, ARC_X1 = 148;  // arcade from the mountain-side drop to the town wall
export const CH_BOT = 26.4, WATER_Y = 27.95, YTOP = 28.2;
export const COR_Y = 18.5;                // cornice between the two tiers (18.5 .. 19.0)
export const ROUTE_X0 = -1350, ROUTE_X1 = -648;

const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function Gx(x) {
  if (x <= -660) return 27.5 + (-660 - x) * 0.04;
  if (x <= -600) return 27.5 - 5.5 * sstep(-660, -600, x);
  if (x <= -260) return 22 - 4 * (x + 600) / 340;
  if (x <= -60) return 18 * (1 - sstep(-260, -60, x));
  if (x <= 40) return 0;
  if (x <= 140) return 27 * sstep(40, 140, x);
  return 27;
}
export function noise(x, z) {
  return Math.sin(x * 0.031 + z * 0.017) * 0.9 + Math.sin(x * 0.013 - z * 0.041 + 1.3) * 1.1 + Math.sin(x * 0.11 + z * 0.093) * 0.25;
}
export const routeZ = x => (x < -700 ? 18 * Math.sin((x + 700) / 80) : 0);
// ground height: profile + noise, flattened along the aqueduct, the plaza and the town
export function G(x, z) {
  let amp = 1;
  if (x > -700 && x < 160) amp = Math.min(amp, sstep(8, 30, Math.abs(z)));
  if (x < -640) amp = Math.min(amp, sstep(4, 14, Math.abs(z - routeZ(x))));
  if (x > -70 && x < 45) amp = Math.min(amp, sstep(70, 120, Math.abs(z)));
  if (x > 135) amp = 0;
  const big = x < -700 ? sstep(-700, -900, x) * 6 * Math.sin(x * 0.007 + z * 0.011) * Math.sin(z * 0.006 + 0.4) : 0;
  return Gx(x) + amp * (noise(x, z) * 1.2 + big);
}

// ---------- instanced parts ----------
// items: {p:[x,y,z] centre, s:[w,h,d], r?: rotY, c?: hex, ...anything else for growth keys}
export class Inst {
  constructor(parent, geo, material, items, { cast = true, recv = true } = {}) {
    this.items = items; this.geo = geo;
    this.mesh = new THREE.InstancedMesh(geo, material, Math.max(1, items.length));
    this.mesh.castShadow = cast; this.mesh.receiveShadow = recv; parent.add(this.mesh);
    this.d = new THREE.Object3D(); this.col = new THREE.Color();
    items.forEach((o, i) => { if (o.c != null) this.mesh.setColorAt(i, this.col.set(o.c)); });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.apply(() => 1, true);
  }
  // k(item) in 0..1: 0 hides, between scales the height up from the bottom (growth)
  apply(k, force = false) {
    const d = this.d; let changed = force;
    if (!this.last) this.last = new Float32Array(this.items.length).fill(-1);
    this.items.forEach((o, i) => {
      const v = Math.max(0, Math.min(1, k(o, i)));
      if (!force && Math.abs(v - this.last[i]) < 1e-4) return;
      this.last[i] = v; changed = true;
      const h = o.s[1] * Math.max(1e-3, v);
      d.position.set(o.p[0], o.p[1] - o.s[1] / 2 + h / 2, o.p[2]);
      d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0);
      d.scale.set(v > 0 ? o.s[0] : 1e-4, v > 0 ? h : 1e-4, v > 0 ? o.s[2] : 1e-4);
      d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix);
    });
    if (changed) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.computeBoundingSphere(); }
  }
}
export const unitBox = () => new THREE.BoxGeometry(1, 1, 1);
export function prismGeo() { // gable roof: base 1x1 at y 0, ridge along z at y 1
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, -0.5, -0.5); g.computeVertexNormals(); return g;
}
// spandrel between two pier centres: width P, from springing (y 0) to R+band, semicircular opening radius R
export function spandrelGeo(P, R, band, depth) {
  const s = new THREE.Shape();
  s.moveTo(-P / 2, 0); s.lineTo(-R, 0); s.absarc(0, 0, R, Math.PI, 0, true); s.lineTo(P / 2, 0);
  s.lineTo(P / 2, R + band); s.lineTo(-P / 2, R + band); s.lineTo(-P / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 });
  g.translate(0, -(R + band) / 2, -depth / 2); g.computeVertexNormals(); return g; // centred so Inst growth works
}
export function stdMat(color = 0xffffff, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.9, metalness: 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1, vertexColors: !!o.vertexColors, map: o.map || null, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1 });
}

// ---------- terrain mesh with vertex colours ----------
export function terrain(parent, x0, x1, z0, z1, step, colorAt) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, G(x, z)); colorAt(x, z, c); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, stdMat(0xffffff, { vertexColors: true, flat: true })); m.receiveShadow = true; parent.add(m); return m;
}

// ---------- houses (axis aligned) -> lists for Inst ----------
const WALLS = [0xeadcc0, 0xdcc49a, 0xf0e7d4, 0xd9b98d, 0xe5cfa8, 0xcfb28a], ROOFS = [0xb85a3c, 0xc4683f, 0xa9523a, 0xcf7a4c];
export function house(L, r, x, y, z, w, d, h) {
  L.walls.push({ p: [x, y + h / 2 - 0.5, z], s: [w, h + 1, d], c: WALLS[Math.floor(r() * WALLS.length)] });
  L.roofs.push({ p: [x, y + h + 1.1, z], s: [w + 0.6, 2.2, d + 0.6], c: ROOFS[Math.floor(r() * ROOFS.length)] });
  const floors = Math.max(1, Math.floor(h / 3));
  for (let f = 0; f < floors; f++) {
    const wy = y + 1.7 + f * 3;
    for (let a = -w / 2 + 1.4; a <= w / 2 - 1.2; a += 2.6) for (const s of [-1, 1]) if (r() < 0.85)
      L.wins.push({ p: [x + a, wy, z + s * (d / 2 + 0.04)], s: [0.9, 1.25, 0.12], c: r() < 0.25 ? 0x6a8fa8 : 0x3b3229 });
    for (let a = -d / 2 + 1.4; a <= d / 2 - 1.2; a += 2.6) for (const s of [-1, 1]) if (r() < 0.85)
      L.wins.push({ p: [x + s * (w / 2 + 0.04), wy, z + a], s: [0.12, 1.25, 0.9], c: r() < 0.25 ? 0x6a8fa8 : 0x3b3229 });
  }
  L.boxes.push([x - w / 2 - 0.7, z - d / 2 - 0.7, x + w / 2 + 0.7, z + d / 2 + 0.7, y + h + 2.4]);
}

// ---------- flowing water texture ----------
export function flowTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#3f93c8'; g.fillRect(0, 0, 128, 32);
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? 'rgba(170,220,245,0.55)' : 'rgba(255,255,255,0.8)'; const x = (i * 37) % 128, y = (i * 13) % 32; g.fillRect(x, y, 14 + (i % 4) * 6, 2 + (i % 2)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function swirlTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#4a8fb8'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(200,235,250,0.7)'; g.lineWidth = 5;
  for (let a = 0; a < 6; a++) { g.beginPath(); for (let k = 0; k < 60; k++) { const r = 8 + k * 2, th = a * Math.PI / 3 + k * 0.12; g.lineTo(128 + Math.cos(th) * r, 128 + Math.sin(th) * r); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.center.set(0.5, 0.5); return t;
}

// ---------- screen-anchored label: keep it at NDC (sx, sy), height = frac of frame ----------
export function hud(sprite, cam, sx, sy, frac, k = 1, dist = 6) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  sprite.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, sx * half).addScaledVector(u, sy * half);
  const b = sprite.userData.baseScale, h = frac * 2 * half * Math.max(1e-3, k);
  sprite.scale.set(h * b.x / b.y, h, 1); sprite.visible = k > 0.001;
}

// Director with path shots: shot.path(u, t) -> {pos:[..], look:[..]} (punch zooms still apply)
export function makeDirector(anim, camera) {
  class Dir2 extends anim.Director {
    add(shot) { if (shot.path && !shot.from) { shot.from = shot.to = { pos: [0, 0, 1], look: [0, 0, 0] }; } return super.add(shot); }
    apply(t) {
      const i = super.apply(t), s = this.shots[i];
      if (s.path) {
        const t1 = this.shots[i + 1] ? this.shots[i + 1].t0 : s.t0 + 6, u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
        const { pos, look } = s.path(u, t); this.cam.position.set(...pos); this.cam.lookAt(...look);
      }
      this.cam.updateMatrixWorld(); return i;
    }
  }
  return new Dir2(camera);
}
