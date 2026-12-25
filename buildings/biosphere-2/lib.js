// Biosphere 2 helpers: follow-camera shots, instanced glass panes on parametric surfaces, desert props.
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

// Instanced boxes from a list of {p:[x,y,z], s:[sx,sy,sz], r:rotY}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Glass pane texture: pale tinted glass with a white steel frame around the edge.
export function paneTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = 'rgba(160,205,232,0.30)'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(250,251,252,1)'; g.lineWidth = 12; g.strokeRect(6, 6, 116, 116);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 108); g.lineTo(108, 20); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Generic: subdivide a surface P(s,t) (s,t in 0..1) into nu x nv panes; normals point away from `inside`.
export function surfPanes(out, P, nu, nv, inside, tag = 0) {
  const I = new THREE.Vector3(...inside);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const p00 = P(i / nu, j / nv), p10 = P((i + 1) / nu, j / nv), p01 = P(i / nu, (j + 1) / nv), p11 = P((i + 1) / nu, (j + 1) / nv);
    const c = p00.clone().add(p10).add(p01).add(p11).multiplyScalar(0.25);
    const u = p10.clone().add(p11).sub(p00).sub(p01).multiplyScalar(0.5);
    const v = p01.clone().add(p11).sub(p00).sub(p10).multiplyScalar(0.5);
    if (u.lengthSq() < 1e-4 || v.lengthSq() < 1e-4) continue;
    const n = u.clone().cross(v).normalize();
    if (n.dot(c.clone().sub(I)) < 0) n.negate();
    out.push({ c, u, v, n, tag });
  }
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// Truncated rectangular pyramid tier: base w0 x d0 at y0, top w1 x d1 at y1, centred on (cx, cz). Glazed sides + top cap.
export function frustumPanes(out, cx, cz, y0, y1, w0, d0, w1, d1, cell = 3.4, tag = 0) {
  const inside = [cx, y0, cz];
  const corner = (w, d, y, sx, sz) => V3(cx + sx * w / 2, y, cz + sz * d / 2);
  const faces = [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]];
  for (const [[ax, az], [bx, bz]] of faces) {
    const A0 = corner(w0, d0, y0, ax, az), B0 = corner(w0, d0, y0, bx, bz), A1 = corner(w1, d1, y1, ax, az), B1 = corner(w1, d1, y1, bx, bz);
    const P = (s, t) => A0.clone().lerp(B0, s).lerp(A1.clone().lerp(B1, s), t);
    const nu = Math.max(1, Math.round(A0.distanceTo(B0) / cell)), nv = Math.max(1, Math.round(A0.distanceTo(A1) / cell));
    surfPanes(out, P, nu, nv, inside, tag);
  }
  const P = (s, t) => V3(cx - w1 / 2 + s * w1, y1, cz - d1 / 2 + t * d1);
  surfPanes(out, P, Math.max(1, Math.round(w1 / cell)), Math.max(1, Math.round(d1 / cell)), [cx, y1 - 5, cz], tag);
}
// Half-cylinder vault along z, radius r, from cz-len/2 to cz+len/2, with fan end walls.
export function vaultPanes(out, cx, cz, len, r, cell = 3.4, tag = 0) {
  const P = (s, t) => V3(cx + r * Math.cos(Math.PI * s), r * Math.sin(Math.PI * s), cz - len / 2 + t * len);
  surfPanes(out, P, Math.max(4, Math.round(Math.PI * r / cell)), Math.max(1, Math.round(len / cell)), [cx, 0, cz], tag);
  for (const e of [-1, 1]) {
    const Q = (s, t) => V3(cx + r * t * Math.cos(Math.PI * s), r * t * Math.sin(Math.PI * s), cz + e * len / 2);
    surfPanes(out, Q, 6, 2, [cx, r * 0.3, cz], tag);
  }
}
// Plain gabled greenhouse: walls x0..x1, z0..z1, eave height h, ridge height hr (ridge along x).
export function gablePanes(out, x0, x1, z0, z1, h, hr, cell = 4.5) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, inside = [cx, h * 0.5, cz];
  const quad = (A, B, C, D) => { const nu = Math.max(1, Math.round(A.distanceTo(B) / cell)), nv = Math.max(1, Math.round(A.distanceTo(C) / cell)); surfPanes(out, (s, t) => A.clone().lerp(B, s).lerp(C.clone().lerp(D, s), t), nu, nv, inside); };
  quad(V3(x0, 0, z1), V3(x1, 0, z1), V3(x0, h, z1), V3(x1, h, z1));
  quad(V3(x0, 0, z0), V3(x1, 0, z0), V3(x0, h, z0), V3(x1, h, z0));
  quad(V3(x0, 0, z0), V3(x0, 0, z1), V3(x0, h, z0), V3(x0, h, z1));
  quad(V3(x1, 0, z0), V3(x1, 0, z1), V3(x1, h, z0), V3(x1, h, z1));
  quad(V3(x0, h, z1), V3(x1, h, z1), V3(x0, hr, cz), V3(x1, hr, cz));
  quad(V3(x0, h, z0), V3(x1, h, z0), V3(x0, hr, cz), V3(x1, hr, cz));
  for (const x of [x0, x1]) { // gable triangles
    const A = V3(x, h, z0), B = V3(x, h, z1), R = V3(x, hr, cz);
    surfPanes(out, (s, t) => A.clone().lerp(B, s).lerp(R, t), Math.round((z1 - z0) / cell), 3, inside);
  }
}

// Instanced pane set with per-frame placement (offset along any vector, uniform scale).
export class PaneSet {
  constructor(parent, panes, material) {
    this.p = panes; this.n = panes.length;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, Math.max(1, this.n));
    this.mesh.castShadow = false; this.mesh.receiveShadow = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    parent.add(this.mesh); this._m = new THREE.Matrix4(); this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._q = new THREE.Vector3();
  }
  place(i, off, s = 1) {
    const p = this.p[i], k = Math.max(1e-4, s);
    this._m.makeBasis(this._a.copy(p.u).multiplyScalar(k), this._b.copy(p.v).multiplyScalar(k), p.n);
    this._q.copy(p.c); if (off) this._q.add(off);
    this._m.setPosition(this._q); this.mesh.setMatrixAt(i, this._m);
  }
  commit() { this.mesh.instanceMatrix.needsUpdate = true; }
}

// Rotate a half-geometry (phi/theta length = PI) so that it covers x >= 0.
export function orientHalfPosX(geo) {
  for (let k = 0; k < 4; k++) { geo.computeBoundingBox(); const b = geo.boundingBox; if (b.min.x > -0.05 * (b.max.x - b.min.x)) return geo; geo.rotateY(Math.PI / 2); }
  return geo;
}

// Saguaro cactus: trunk + 0-3 arms.
const _cyl = new THREE.CylinderGeometry(1, 1, 1, 8);
export function saguaro(kit, parent, [x, y, z], s = 1, seed = 1, color = 0x5c8a4a) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const m = kit.mat(color);
  const seg = (px, py, pz, r, h, rz = 0) => { const c = new THREE.Mesh(_cyl, m); c.scale.set(r, h, r); c.position.set(px, py, pz); c.rotation.z = rz; c.castShadow = true; g.add(c); return c; };
  const H = 5.5 * s, R = 0.33 * s;
  seg(0, H / 2, 0, R, H);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(R, 8, 6), m); tip.position.y = H; g.add(tip);
  let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const arms = Math.floor(rnd() * 3.2);
  for (let a = 0; a < arms; a++) {
    const side = a % 2 ? -1 : 1, ay = H * (0.35 + rnd() * 0.25), out = 1.0 * s, up = H * (0.25 + rnd() * 0.2);
    const ang = rnd() * Math.PI;
    const arm = new THREE.Group(); arm.rotation.y = ang; g.add(arm);
    const h1 = new THREE.Mesh(_cyl, m); h1.scale.set(R * 0.7, out, R * 0.7); h1.rotation.z = Math.PI / 2; h1.position.set(side * out / 2, ay, 0); arm.add(h1);
    const v1 = new THREE.Mesh(_cyl, m); v1.scale.set(R * 0.7, up, R * 0.7); v1.position.set(side * out, ay + up / 2, 0); v1.castShadow = true; arm.add(v1);
  }
  return g;
}

// Canvas noise texture (for concrete / soil faces).
export function noiseTexture(base, spread = 18, seed = 3, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let r = seed; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const [R, G, B] = base;
  for (let y = 0; y < size; y += 4) for (let x = 0; x < size; x += 4) { const d = (rnd() - 0.5) * spread; g.fillStyle = `rgb(${R + d | 0},${G + d | 0},${B + d | 0})`; g.fillRect(x, y, 4, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function skyTex(top, hor) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Arrow along +y of length 1 (scale.y = length), for pressure arrows.
export function arrow(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.7, 8), m); shaft.position.y = 0.35;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.3, 10), m); head.position.y = 0.85;
  g.add(shaft, head); return g;
}

// Oxygen tanker truck facing +x.
export function tanker(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3, 2.6, 2.5], 0x2f6fb0, [5.6, 0.6, 0]);
  kit.box(g, [1.2, 1.0, 2.3], 0x2d3a46, [6.4, 2.0, 0]);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 8.5, 16), kit.mat(0xeef1f4, { metalness: 0.5, roughness: 0.35 }));
  tank.rotation.z = Math.PI / 2; tank.position.set(0, 2.2, 0); tank.castShadow = true; g.add(tank);
  kit.box(g, [9, 0.4, 2.2], 0x444a50, [0.5, 0.5, 0]);
  for (const x of [-3, -1.6, 5.6]) for (const z of [-1.1, 1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w);
  }
  return g;
}
