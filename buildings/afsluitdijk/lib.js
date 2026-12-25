// Afsluitdijk helpers. withFollow / placeHud / movRod / setRod / rain / house adapted from
// canal-du-midi, evergreen-point-floating-bridge and maeslantkering libs; the camera-following wave patch,
// dam profile, brushwood mat, dredger and plus-block parts are new.
import * as THREE from 'three';

export const sstep = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const hash2 = hash;
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz) * 2 - 1;
}

// ---------- follow shots: shot.fn(t, u) -> {pos, look} ----------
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
    dir.post.forEach(f => f(t, dir.cam));          // post hooks run after the camera is placed
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- HUD overlay at a fixed screen spot (NDC sx, sy), height = frac of frame height ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- rods with movable ends ----------
const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6); rodGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function movRod(parent, material, radius) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = true; m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _a.set(...a); _b.set(...b); const d = _b.sub(_a), len = d.length() * k;
  m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r); m.visible = len > 0.01;
}

// ---------- rain streaks around the camera ----------
export function rain(parent, n, rng) {
  const geo = new THREE.BoxGeometry(0.06, 3.2, 0.06);
  const mat = new THREE.MeshBasicMaterial({ color: 0xdde6ee, transparent: true, opacity: 0.55, fog: false });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; parent.add(im);
  const r = rng(99), seeds = Array.from({ length: n }, () => [r() * 2 - 1, r(), r() * 2 - 1, 30 + r() * 20]);
  const o = new THREE.Object3D();
  im.userData.update = (t, c, k) => {
    im.visible = k > 0.02; if (!im.visible) return;
    seeds.forEach(([sx, sy, sz, v], i) => {
      const y = 30 - ((sy * 60 + t * v) % 60);
      o.position.set(c.x + sx * 45, c.y + y, c.z + sz * 45); o.rotation.set(0.25, 0, 0.12);
      o.scale.setScalar(i < n * k ? 1 : 0.0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---------- simple Dutch house (pitched roof along x) ----------
export function house(kit, parent, [x, y, z], w = 7, d = 6, h = 4, rot = 0, wallC = 0xb8553f, roofC = 0x3f4a52) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h, d], wallC, [0, 0, 0]);
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.3, 0), new THREE.Vector2(d / 2 + 0.3, 0), new THREE.Vector2(0, h * 0.8)]);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: w + 0.4, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.4) / 2); rg.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rg, kit.mat(roofC)); roof.position.y = h; roof.castShadow = true; g.add(roof);
  kit.box(g, [w * 0.2, h * 0.3, 0.1], 0xf4f1ea, [-w * 0.22, h * 0.4, d / 2 + 0.02]);
  kit.box(g, [w * 0.2, h * 0.3, 0.1], 0xf4f1ea, [w * 0.22, h * 0.4, d / 2 + 0.02]);
  return g;
}
// Windmill with rotating sails. Returns {group, sails}
export function windmill(kit, parent, [x, y, z], s = 1, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(s); parent.add(g);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 12, 8), kit.mat(0x5d534a)); body.position.y = 6; body.castShadow = true; g.add(body);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3, 8), kit.mat(0x3f4a52)); cap.position.y = 13.4; cap.castShadow = true; g.add(cap);
  const sails = new THREE.Group(); sails.position.set(0, 12, 3); g.add(sails);
  for (let k = 0; k < 4; k++) { const p = new THREE.Group(); p.rotation.z = k * Math.PI / 2; sails.add(p); kit.box(p, [1.6, 9, 0.2], 0xf4f1ea, [0, 0.5, 0]); kit.box(p, [0.3, 9.5, 0.3], 0x6b5a48, [-0.9, 0.2, 0]); }
  return { group: g, sails };
}

// ---------- tug along +x ----------
export function tug(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [11, 2.4, 4.4], color, [0, -1.2, 0]);
  kit.box(g, [4, 2.6, 3.4], 0xf4f1ea, [0.8, 1.2, 0]);
  kit.box(g, [4.1, 0.7, 3.5], 0x2d3a46, [0.8, 3.2, 0]);
  kit.box(g, [1, 2.4, 1], 0x3a3f47, [-0.8, 3.8, 0]);
  return g;
}
// small sail boat along +x
export function sailboat(kit, parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 1.2, 2.4], color, [0, -0.6, 0]);
  kit.box(g, [0.25, 9, 0.25], 0x8a6a4a, [0.5, 0.4, 0]);
  const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.6, 1, 0), new THREE.Vector3(0.6, 9, 0), new THREE.Vector3(-3.2, 1, 0)]), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, side: THREE.DoubleSide, roughness: 0.8 }));
  sail.geometry.computeVertexNormals(); sail.castShadow = true; g.add(sail);
  return g;
}

// ---------- camera-following wave patch ----------
// level(x,z,t) = still-water height, waves(x,z,t) = wave displacement; colorFn(x,z,c) sets vertex colour.
export function wavePatch(parent, size, cells, level, waves, colorFn) {
  const geo = new THREE.PlaneGeometry(size, size, cells, cells); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, base = Float32Array.from(p.array), cols = new Float32Array(p.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, flatShading: true });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const step = size / cells, c = new THREE.Color(), half = size / 2;
  m.userData.update = (t, cx, cz) => {
    const ox = Math.round(cx / step) * step, oz = Math.round(cz / step) * step; m.position.set(ox, 0, oz);
    for (let i = 0; i < p.count; i++) {
      const lx = base[i * 3], lz = base[i * 3 + 2], x = lx + ox, z = lz + oz;
      const e = Math.max(Math.abs(lx), Math.abs(lz)), fade = sstep((half - e) / 70);
      const w = waves(x, z, t) * fade;
      p.array[i * 3 + 1] = level(x, z, t) + w;
      colorFn(x, z, c); c.offsetHSL(0, 0, w * 0.11); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    p.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  return m;
}
// coarse far water: still level + colour
export function farWater(parent, size, cells, level, colorFn, dy = -0.3) {
  const geo = new THREE.PlaneGeometry(size, size, cells, cells); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const c = new THREE.Color();
  m.userData.update = t => {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); p.setY(i, level(x, z, t) + dy);
      colorFn(x, z, c); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    p.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  return m;
}

// ---------- dam cross-section (z, y) profile, extruded along +x for `len` ----------
export const DAM_PROFILE = [[-85, -6], [-55, 2], [-42, 7.25], [-36, 7.25], [-28, 4.5], [30, 4.5], [60, 1], [75, -6]];
export function damGeo(len, colorAt) {
  const shape = new THREE.Shape(DAM_PROFILE.map(([z, y]) => new THREE.Vector2(-z, y + 6)));
  let geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);                     // local z (extrusion) -> world x ; shape x (-z) -> world z
  geo = geo.toNonIndexed();
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 - 6;
    colorAt(cz, cy, c); for (let k = 0; k < 3; k++) { cols[(i + k) * 3] = c.r; cols[(i + k) * 3 + 1] = c.g; cols[(i + k) * 3 + 2] = c.b; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  return geo;                                   // y = 0 is the seabed (world -6)
}
export const damSurfaceY = z => {                // crest surface height at world z
  const P = DAM_PROFILE;
  for (let k = 0; k < P.length - 1; k++) { const [z0, y0] = P[k], [z1, y1] = P[k + 1]; if (z >= z0 && z <= z1) return y0 + (y1 - y0) * (z - z0) / (z1 - z0); }
  return -6;
};

// ---------- brushwood mattress (woven grid) ----------
export function brushMat(kit, parent, w, d) {
  const g = new THREE.Group(); parent.add(g);
  const cA = 0x8a6a42, cB = 0x6f5435;
  for (let x = -w / 2; x <= w / 2; x += 2.2) kit.box(g, [0.7, 0.5, d], cA, [x, 0, 0]);
  for (let z = -d / 2; z <= d / 2; z += 2.2) kit.box(g, [w, 0.45, 0.7], cB, [0, 0.2, z]);
  kit.box(g, [w, 0.3, d], 0x7a5d3a, [0, -0.2, 0]);
  return g;
}

// ---------- plus-shaped concrete block (two crossed bars) ----------
export function plusGeos() {
  const a = new THREE.BoxGeometry(3.0, 1.0, 1.0), b = new THREE.BoxGeometry(1.0, 1.0, 3.0), c = new THREE.BoxGeometry(1.0, 2.2, 1.0);
  return [a, b, c];
}
