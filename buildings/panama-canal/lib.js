// Panama Canal helpers: value noise, morphable heightfield terrain, instanced forest, ships with instanced
// containers, mule locomotives, steam shovels, wave water, movable rods, follow-camera shots
// (withFollow / movRod / setRod / waveWater adapted from maeslantkering/lib.js).
import * as THREE from 'three';

// ---------- noise ----------
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz) * 2 - 1;
}
export const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.1 + 5.3, z * 2.1 + 3.1) * 0.28 + vnoise(x * 4.3 + 11.7, z * 4.3 + 7.9) * 0.12;
export const sstep = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// ---------- follow shots ----------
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

// ---------- terrain ----------
// Heightfield over [x0,z0,x1,z1] (local coords of parent). update() re-evaluates hfn and colours.
export function heightfield(parent, [x0, z0, x1, z1], cell, hfn, colorFn) {
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell);
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = true; m.frustumCulled = false; parent.add(m);
  const c = new THREE.Color();
  m.userData.update = () => {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = hfn(x, z);
      p.setY(i, y); colorFn(x, z, y, c); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    p.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  m.userData.update();
  return m;
}

// Instanced forest. trees: [{x,z,s}] in parent-local coords. update(groundFn, showFn(tree, groundY) -> bool)
export function forest(parent, trees, rng) {
  const geo = new THREE.IcosahedronGeometry(1, 0); geo.scale(1, 1.25, 1);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const im = new THREE.InstancedMesh(geo, mat, trees.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  const r = rng(404), c = new THREE.Color(), pal = [0x5e9a48, 0x6faa55, 0x4f8a3e, 0x7fb35a, 0x3f7a3a];
  trees.forEach((t, i) => { c.setHex(pal[Math.floor(r() * pal.length)]); im.setColorAt(i, c); t.ry = r() * 6; });
  parent.add(im);
  const o = new THREE.Object3D();
  im.userData.update = (ground, show) => {
    trees.forEach((t, i) => {
      const y = ground(t.x, t.z), on = show(t, y);
      o.position.set(t.x, y + t.s * 1.6, t.z); o.rotation.set(0, t.ry, 0); o.scale.setScalar(on ? t.s * 2.2 : 1e-4); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---------- vessels ----------
const CONT = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xd9823b];
// Cargo ship pointing along +x, origin at the waterline centre.
export function ship(kit, parent, len, W, hullColor, seed, rng) {
  const g = new THREE.Group(), r = rng(seed);
  kit.box(g, [len, 7, W], hullColor, [0, -4, 0]);
  const bow = kit.box(g, [W * 0.75, 7, W * 0.75], hullColor, [len / 2, -4, 0]); bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 1);
  kit.box(g, [len + 0.4, 1.1, W + 0.4], 0xf4f1ea, [0, 2.4, 0]);
  kit.box(g, [len * 0.9, 0.6, W * 0.9], 0x8a4f3c, [0, 2.9, 0]);
  const list = [], bays = Math.floor(len * 0.6 / 6.6), rows = Math.max(3, Math.floor(W / 2.7));
  for (let b = 0; b < bays; b++) {
    const h = 1 + Math.floor(r() * 4);
    for (let row = 0; row < rows; row++) for (let l = 0; l < h; l++) {
      if (r() < 0.08) continue;
      list.push({ p: [-len * 0.27 + b * 6.6, 3.2 + l * 2.6 + 1.3, (row - (rows - 1) / 2) * (W / rows)], s: [6.1, 2.5, W / rows - 0.25], c: CONT[Math.floor(r() * CONT.length)] });
    }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), list.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => { o.position.set(...q.p); o.scale.set(...q.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(q.c)); });
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  const bx = -len * 0.4;
  kit.box(g, [8, 12, W * 0.85], 0xf4f1ea, [bx, 3.2, 0]);
  kit.box(g, [8.4, 1.3, W * 0.9], 0x2d3a46, [bx, 13.4, 0]);
  kit.box(g, [10, 0.5, W + 2], 0xf4f1ea, [bx, 15, 0]);
  kit.box(g, [3, 5, 3], 0x3a3f47, [bx - 4, 15.2, 0]);
  kit.box(g, [3.1, 1, 3.1], 0xe8402f, [bx - 4, 19.2, 0]);
  parent.add(g); g.userData.len = len; g.userData.W = W; return g;
}
export function tug(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [16, 4, 6.5], color, [0, -2.5, 0]);
  kit.box(g, [6, 3.6, 4.6], 0xf4f1ea, [1, 1.5, 0]);
  kit.box(g, [6.2, 1, 4.8], 0x2d3a46, [1, 4.1, 0]);
  kit.box(g, [1.4, 3, 1.4], 0x3a3f47, [-2, 5, 0]);
  parent.add(g); return g;
}
// Mule (electric towing locomotive). Origin at the rail level, facing +x.
export function mule(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [9, 0.8, 3.4], 0x3a3f47, [0, 0, 0]);
  kit.box(g, [8.4, 2.6, 3.4], 0xcfd5da, [0, 0.8, 0], { metalness: 0.3, roughness: 0.5 });
  kit.box(g, [8.5, 0.5, 3.5], 0xe8402f, [0, 1.5, 0]);
  for (const x of [-3.2, 3.2]) { kit.box(g, [2.2, 1.6, 3.0], 0xcfd5da, [x, 3.4, 0]); kit.box(g, [2.3, 0.8, 3.1], 0x2d3a46, [x, 4.0, 0]); }
  const drum = kit.box(g, [1.6, 1.6, 1.6], 0xf2b632, [0, 3.4, 0]);
  parent.add(g); g.userData.drum = drum; return g;
}
// Steam shovel (dig front): body + boom + bucket. userData.dig(t)
export function shovel(kit, parent, color = 0x3a3f47) {
  const g = new THREE.Group();
  kit.box(g, [8, 1.2, 4.6], 0x2b2b2b, [0, 0, 0]);
  const top = new THREE.Group(); top.position.y = 1.2; g.add(top);
  kit.box(top, [7, 4, 4.4], color, [-0.5, 0, 0]);
  kit.box(top, [1, 3, 1], 0x222222, [-2.5, 4, 0]);
  const boom = new THREE.Group(); boom.position.set(2.8, 2, 0); top.add(boom);
  kit.box(boom, [9, 0.8, 0.8], 0x9a7b4f, [4.5, 0, 0]);
  const bucket = kit.box(boom, [2, 2, 2.4], 0x555555, [9, -1, 0]);
  parent.add(g);
  g.userData.dig = t => { boom.rotation.z = 0.25 + 0.35 * Math.sin(t * 2.4); top.rotation.y = 0.5 * Math.sin(t * 1.2); };
  return g;
}

// ---------- wave water ----------
export function waveWater(parent, color, [w, d], [sx, sz], hfn, opts = {}) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  m.userData.update = t => {
    const ox = m.position.x, oz = m.position.z;
    for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = hfn(base[i * 3] + ox, base[i * 3 + 2] + oz, t);
    p.needsUpdate = true;
  };
  return m;
}
