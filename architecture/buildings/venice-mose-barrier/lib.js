// MOSE barrier helpers. mergeItems/house/islandItems/vaporetto copied from venice/lib.js; withFollow/movRod/setRod/ship/waveWater/rain/placeHud copied from thames-barrier/lib.js (copied, not imported). Gate builder is new.
import * as THREE from 'three';
// ---- merge many boxes / geometries into one vertex-coloured mesh ----
// item: {s:[w,h,d], p:[x,y,z] (bottom centre), c:hex, rx, ry, rz}  or  {geo, p, c, rx, ry, rz} (geo is centred as given)
export function mergeItems(items, opts = {}) {
  const pos = [], nor = [], col = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), one = new THREE.Vector3(1, 1, 1);
  for (const it of items) {
    let g = it.geo ? it.geo.clone() : new THREE.BoxGeometry(...it.s);
    if (!it.geo) g.translate(0, it.s[1] / 2, 0);
    if (g.index) g = g.toNonIndexed();
    e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(...it.p), q, it.scale ? new THREE.Vector3(...it.scale) : one);
    g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    c.set(it.c);
    for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) col.push(c.r, c.g, c.b);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = opts.material || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = opts.cast ?? true; mesh.receiveShadow = true;
  return mesh;
}

export const WALLS = [0xd9a36a, 0xc8634a, 0xe8cfa6, 0xdc8f7c, 0xe2b65c, 0xb85a42, 0xefe2c8, 0xcf7f5c];
export const ROOF = 0xa9533b, WIN = 0x3a322c, STONE = 0xeeeae0, PAVE = 0xd9d2c4, ALGAE = 0x58664a;

// One Venetian row house. Frame: u along the facade, v outward (facade at v = +d/2), y up.
// face: 0:+z 1:+x 2:-z 3:-x ; (cx, cz) centre in island-local coords
export function house(items, rand, [cx, y0, cz], w, d, h, face, wallColor) {
  const map = (u, v) => [[u, v], [v, -u], [-u, -v], [-v, u]][face];
  const sz = (a, b) => (face % 2 ? [b, a] : [a, b]);   // swap sizes for x-facing houses
  const add = (s, [u, y, v], c) => { const [x, z] = map(u, v); const [sw, sd] = sz(s[0], s[2]); items.push({ s: [sw, s[1], sd], p: [cx + x, y0 + y, cz + z], c }); };
  add([w, h, d], [0, 0, 0], wallColor);
  add([w + 0.5, 0.7, d + 0.5], [0, h, 0], ROOF);
  // windows: rows per 3 m floor, columns every ~2.2 m
  const floors = Math.floor((h - 1.5) / 3), cols = Math.max(1, Math.floor(w / 2.3));
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const u = (k - (cols - 1) / 2) * (w / cols);
    if (f === 0) { if (k === Math.floor(cols / 2)) add([1.5, 2.4, 0.3], [u, 0, d / 2], 0x4a3a2e); continue; }
    add([0.9, 1.5, 0.25], [u, f * 3 + 0.9, d / 2], WIN);
    if (f === 1 && rand() < 0.25) add([w * 0.6, 0.15, 0.9], [0, f * 3 + 0.75, d / 2 + 0.4], 0xf4efe4);   // balcony
  }
  if (rand() < 0.6) {                                    // Venetian funnel chimney
    const u = (rand() - 0.5) * w * 0.6, v = (rand() - 0.5) * d * 0.5;
    add([0.6, 2.2, 0.6], [u, h + 0.6, v], 0xc9a58a);
    add([1.2, 0.9, 1.2], [u, h + 2.6, v], 0xb06a50);
  }
}

// Island: stone base + algae band + row houses around the edge. Returns item list (island-local coords).
export function islandItems(rand, W, D, { houses = true, skip = null, hMin = 8, hMax = 15 } = {}) {
  const it = [];
  it.push({ s: [W, 1.8, D], p: [0, -1.2, 0], c: PAVE });
  it.push({ s: [W + 0.3, 0.45, D + 0.3], p: [0, -0.15, 0], c: ALGAE });
  if (!houses) return it;
  const dep = 8, inset = 2, top = 0.6;
  const run = (len, f) => {               // fill one edge with houses
    let u = -len / 2;
    while (u < len / 2 - 4) {
      const w = Math.min(len / 2 - u, 5.5 + rand() * 3.5); const uc = u + w / 2; u += w;
      const h = hMin + rand() * (hMax - hMin), col = WALLS[Math.floor(rand() * WALLS.length)];
      let cx, cz;
      if (f === 0) { cx = uc; cz = D / 2 - inset - dep / 2; } else if (f === 2) { cx = -uc; cz = -D / 2 + inset + dep / 2; }
      else if (f === 1) { cx = W / 2 - inset - dep / 2; cz = -uc; } else { cx = -W / 2 + inset + dep / 2; cz = uc; }
      if (skip && skip(cx, cz)) continue;
      house(it, rand, [cx, top, cz], w - 0.15, dep, h, f, col);
    }
  };
  run(W - 2 * inset, 0); run(W - 2 * inset, 2);
  run(D - 2 * inset - 2 * dep, 1); run(D - 2 * inset - 2 * dep, 3);
  // little campo tree / well in the middle
  if (rand() < 0.6) it.push({ s: [1.4, 1.0, 1.4], p: [(rand() - 0.5) * 6, top, (rand() - 0.5) * 4], c: 0xe9e3d6 });
  return it;
}

export function vaporetto(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [16, 1.4, 4.2], 0xf2f0ea, [0, -0.5, 0]);
  kit.box(g, [16.2, 0.4, 4.4], 0x2f4f6a, [0, 0.4, 0]);
  kit.box(g, [10, 2.2, 3.8], 0xeeeeea, [-1, 0.9, 0]);
  kit.box(g, [10.1, 0.9, 3.9], 0x4c6a80, [-1, 1.8, 0], { roughness: 0.3 });
  kit.box(g, [2, 2.6, 2], 0xffffff, [5, 0.9, 0]);
  return g;
}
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

const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 8); rodGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function movRod(parent, material, radius) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = true; m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _a.copy(a); _b.copy(b); const d = _b.sub(_a), len = d.length() * k;
  m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r); m.visible = len > 0.01;
}

// Cargo ship pointing along +x (bow at +x). Origin at waterline centre.
export function ship(kit, parent, len, hullColor, seed, rng) {
  const g = new THREE.Group(), r = rng(seed), W = len * 0.16;
  kit.box(g, [len, 6, W], hullColor, [0, -3.5, 0]);
  const bow = kit.box(g, [W * 0.707, 6, W * 0.707], hullColor, [len * 0.5, -3.5, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [len + 0.4, 1.0, W + 0.4], 0xf4f1ea, [0, 2.2, 0]);
  const cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xd9823b];
  const bays = Math.floor(len * 0.6 / 6.4), rows = 3;
  for (let b = 0; b < bays; b++) {
    const h = 1 + Math.floor(r() * 3);
    for (let row = 0; row < rows; row++) for (let l = 0; l < h; l++) {
      if (r() < 0.08) continue;
      kit.box(g, [6, 2.5, W / rows - 0.3], cols[Math.floor(r() * cols.length)], [-len * 0.22 + b * 6.4, 3.2 + l * 2.5, (row - (rows - 1) / 2) * (W / rows)]);
    }
  }
  kit.box(g, [7, 10, W * 0.9], 0xf4f1ea, [-len * 0.4, 3.2, 0]);
  kit.box(g, [7.4, 1.3, W * 0.95], 0x2d3a46, [-len * 0.4, 11.4, 0]);
  kit.box(g, [2.6, 5, 2.6], 0x3a3f47, [-len * 0.46, 13.2, 0]);
  const wake = kit.box(g, [len * 0.7, 0.06, W * 0.7], 0xa9d6ea, [-len * 0.8, 0.0, 0]); wake.castShadow = false;
  parent.add(g); return g;
}
export function tug(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [16, 4, 6], color, [0, -2.5, 0]);
  kit.box(g, [6, 4, 4.4], 0xf4f1ea, [1, 1.5, 0]);
  kit.box(g, [6.2, 1, 4.6], 0x2d3a46, [1, 4.3, 0]);
  const wake = kit.box(g, [16, 0.06, 4], 0xa9d6ea, [-15, 0.0, 0]); wake.castShadow = false;
  parent.add(g); return g;
}

// Low-poly wave plane. h(x, z, t) gives the height; update(t) moves the vertices.
export function waveWater(parent, color, [w, d], [sx, sz], [cx, cz], hfn) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true, transparent: true, opacity: 1 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; parent.add(m);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  m.userData.update = t => {
    for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = hfn(base[i * 3], base[i * 3 + 2], t);
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}

// Screen-anchored label: keeps a sprite at NDC (nx, ny) with a height of hFrac of the frame.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}
// Rain streaks around the camera (instanced). update(t, camPos, k) k=0..1 intensity.
export function rain(parent, n, rng) {
  const geo = new THREE.BoxGeometry(0.12, 3.6, 0.12);
  const mat = new THREE.MeshBasicMaterial({ color: 0xf2f6fa, transparent: true, opacity: 0.8, fog: false });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; parent.add(im);
  const r = rng(99), seeds = Array.from({ length: n }, () => {
    let sx = r() * 2 - 1, sz = r() * 2 - 1; const d = Math.hypot(sx, sz); if (d < 0.4) { const k = 0.4 / Math.max(d, 1e-3); sx *= k; sz *= k; }
    return [sx, r(), sz, 30 + r() * 20]; });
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
