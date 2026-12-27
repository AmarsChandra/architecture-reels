// Abu Simbel relocation helpers. withFollow, instBoxes, truckTrailer, crowdInst, liveLabel and overlayGuard are copied
// from the kiruna-relocation helpers; the voxel temple builders and palms are new.
import * as THREE from 'three';

// ---------- follow shots (copied pattern from copenhill/lib.js) + post-camera hooks ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.after = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.after.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color} ----------
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, new THREE.Color(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}


// ---------- truck + lowbed trailer (front along +x). Trailer deck top at y≈1.3, deck centre at x=-9 ----------
export function truckTrailer(kit, color = 0x2f6fb3) {
  const g = new THREE.Group();
  kit.box(g, [3.2, 3.2, 2.6], color, [3.2, 0.9, 0]);
  kit.box(g, [0.2, 1.2, 2.2], 0x2d3a46, [4.85, 2.6, 0]);
  kit.box(g, [6, 0.8, 2.4], 0x333333, [1.5, 0.6, 0]);
  kit.box(g, [16, 0.5, 3.0], 0x555b61, [-9, 0.8, 0]);
  const geo = new THREE.CylinderGeometry(0.55, 0.55, 0.5, 10); geo.rotateX(Math.PI / 2);
  const w = [];
  for (const x of [3.6, 0.6, -0.6, -13, -14.2, -15.4]) for (const z of [1.2, -1.2]) w.push({ p: [x, 0.55, z], s: [1, 1, 1] });
  instBoxes(g, kit.mat(0x1d1d1f), w, true, geo);
  kit.box(g, [0.5, 0.5, 2.8], 0xffc94a, [4.85, 0.6, 0], { emissive: 0xffa400, emissiveIntensity: 0.6 });
  return g;
}

// ---------- instanced crowd: people you can move each frame ----------
export function crowdInst(parent, kit, n, color = 0x161616) {
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 1.25, 7), kit.mat(color), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), kit.mat(color), n);
  body.castShadow = head.castShadow = true; parent.add(body, head);
  const d = new THREE.Object3D();
  return {
    body, head, n,
    set(i, x, y, z, s = 1) {
      if (s <= 0) { d.scale.setScalar(0); d.position.set(0, -50, 0); d.updateMatrix(); body.setMatrixAt(i, d.matrix); head.setMatrixAt(i, d.matrix); return; }
      d.rotation.set(0, 0, 0); d.scale.setScalar(s); d.position.set(x, y + 0.63 * s, z); d.updateMatrix(); body.setMatrixAt(i, d.matrix);
      d.position.set(x, y + 1.5 * s, z); d.updateMatrix(); head.setMatrixAt(i, d.matrix);
    },
    done() { body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true; },
  };
}


// ---------- text sprite whose text can change ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- overlay guard: keep labels/bubbles out of the caption band (42–58% of height) and off each other ----------
// Each guarded sprite has userData.anchor (world Vector3). HUD sprites have userData.hud = [ndcX, ndcY, dist].
export function overlayGuard(camera, sprites, { band = 0.16, margin = 0.035 } = {}) {
  const r = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3(), v = new THREE.Vector3();
  return () => {
    r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const placed = [];
    for (const s of sprites) {
      if (!s.visible) continue;
      if (s.userData.hud) {
        const [nx, ny, D] = s.userData.hud, half = D * tanH;
        s.position.copy(camera.position).addScaledVector(f, D).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
        const hh = s.scale.y / half, ww = s.scale.x / half;
        placed.push({ x0: nx - ww / 2, x1: nx + ww / 2, y0: ny - hh / 2, y1: ny + hh / 2 });
        continue;
      }
      const a = s.userData.anchor; if (!a) continue;
      s.position.copy(a);
      if (s.parent) s.parent.updateMatrixWorld();
      const wp = s.getWorldPosition(new THREE.Vector3());
      v.copy(wp).sub(camera.position); const d = v.dot(f); if (d <= camera.near) continue;
      const half = d * tanH, k = 1 / half;
      const xc = v.dot(r) * k, yc = v.dot(u) * k, w = s.scale.x * k, h = s.scale.y * k, cx = s.center.x, cy = s.center.y;
      let x0 = xc - cx * w, x1 = xc + (1 - cx) * w, y0 = yc - cy * h, y1 = yc + (1 - cy) * h;
      let dy = 0;
      const hits = (a0, a1) => a1 > -band - margin && a0 < band + margin;
      if (hits(y0 + dy, y1 + dy)) {
        const up = band + margin - y0, dn = -band - margin - y1;
        dy = (yc >= 0 && y1 + up < 0.95) || y0 + dn < -0.95 ? up : dn;
      }
      // avoid earlier overlays (push in the same direction, or up by default)
      for (let it = 0; it < 4; it++) {
        const o = placed.find(p => x1 > p.x0 && x0 < p.x1 && y1 + dy > p.y0 - 0.02 && y0 + dy < p.y1 + 0.02);
        if (!o) break;
        const goUp = (y0 + y1) / 2 + dy >= (o.y0 + o.y1) / 2;
        dy = goUp ? o.y1 + 0.03 - y0 : o.y0 - 0.03 - y1;
        if (hits(y0 + dy, y1 + dy)) dy = goUp ? band + margin - y0 : -band - margin - y1;
      }
      if (dy) { const off = u.clone().multiplyScalar(dy * half); const w2 = wp.add(off); if (s.parent) s.parent.worldToLocal(w2); s.position.copy(w2); }
      placed.push({ x0, x1, y0: y0 + dy, y1: y1 + dy });
    }
  };
}

// ---------- voxel temples (local coords: facade base centre at origin, temple faces +z) ----------
// Each voxel: {p:[x,y,z], s:size, c:color}. Grid-sampled per part so walls can use bigger voxels than statues.
function sample(out, seen, V, [x0, x1], [y0, y1], [z0, z1], inside, tag) {
  for (let x = x0 + V / 2; x < x1; x += V) for (let y = y0 + V / 2; y < y1; y += V) for (let z = z0 + V / 2; z < z1; z += V) {
    const c = inside(x, y, z); if (c == null || c === false) continue;
    const k = `${tag}|${Math.round(x * 4)},${Math.round(y * 4)},${Math.round(z * 4)}`; if (seen.has(k)) continue; seen.add(k);
    out.push({ p: [x, y, z], s: V, c });
  }
}
const SAND = [0xc08a52, 0xb98249, 0xc8935a, 0xb07a44, 0xc48e55];
const STAT = [0xf2cf96, 0xecc68a, 0xf6d6a0, 0xe8c084];
const pick = (arr, x, y, z) => arr[Math.abs(Math.floor(x * 7.31 + y * 3.17 + z * 5.71 + Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453)) % arr.length];

// Great Temple: battered rock facade (2.5 m voxels) + four seated colossi (1 m voxels), ~44 x 32 m
export function greatTempleVoxels() {
  const out = [], seen = new Set();
  const hw = y => 22 - y * 0.07;
  sample(out, seen, 2.5, [-22.5, 22.5], [0, 32.5], [-10, -5], (x, y, z) => {
    const ax = Math.abs(x); if (ax > hw(y) || y > 32) return null;
    if (ax < 2.5 && y < 7.5 && z > -7.5) return 0x4a3424;            // dark doorway
    return pick(SAND, x, y, z);
  }, 'w');
  // cornice teeth along the top
  sample(out, seen, 1.25, [-20, 20], [32.5, 33.75], [-7.5, -5], (x, y, z) => (Math.floor((x + 40) / 1.25) % 2 ? pick(STAT, x, y, z) : null), 'c');
  // side wings framing the colossi
  sample(out, seen, 1.25, [-22.5, 22.5], [0, 31], [-5, 3.75], (x, y, z) => (Math.abs(x) > 19.6 && Math.abs(x) < hw(y) ? pick(SAND, x, y, z) : null), 'g');
  for (const cx of [-15, -6.2, 6.2, 15]) {
    sample(out, seen, 1.0, [cx - 4, cx + 4], [0, 21], [-5, 3], (x, y, z) => {
      const ad = Math.abs(x - cx), s = pick(STAT, x, y, z);
      if (ad < 3.6 && y < 10.5 && z < -1.5) return pick(SAND, x, y, z);                     // throne
      if (ad < 3.0 && ad > 0.4 && y < 8.5 && z >= -1.5 && z < 2.5) return s;               // shins
      if (ad < 3.0 && y >= 8.5 && y < 10.5 && z < 2.5) return s;                           // lap
      if (ad < 2.6 && y >= 10.5 && y < 15 && z < -1.2) return s;                           // torso
      if (ad > 1.1 && ad < 2.8 && y >= 10.5 && y < 11.5 && z < 2.2) return s;              // forearms on knees
      if (ad < 2.7 && y >= 13.5 && y < 17.5 && z < -2.6) return 0xc9a24a;                  // striped headcloth
      if (ad < 1.5 && y >= 15 && y < 18.2 && z < -0.8) return y > 16.4 && y < 17 && z > -1.2 && ad > 0.3 && ad < 1.0 ? 0x3a2a1e : s; // head + eyes
      if (ad < 1.1 && y >= 18.2 && y < 20.8 && z < -1.6 && z > -3.8) return 0xe9c98f;      // crown
      return null;
    }, 's' + cx);
  }
  return out;
}

// Small temple: 28 m wide facade, six standing figures between buttresses, ~14 m high
export function smallTempleVoxels() {
  const out = [], seen = new Set();
  const hw = y => 15 - y * 0.12;
  sample(out, seen, 2.0, [-16, 16], [0, 14], [-7.5, -3.5], (x, y, z) => {
    const ax = Math.abs(x); if (ax > hw(y)) return null;
    if (ax < 2 && y < 6 && z > -5.5) return 0x4a3424;
    return pick(SAND, x, y, z);
  }, 'w');
  for (const bx of [-14.2, -10.6, -6.2, 6.2, 10.6, 14.2]) sample(out, seen, 0.8, [bx - 0.8, bx + 0.8], [0, 13.6], [-3.6, -0.4], (x, y, z) => (z < -0.4 - y * 0.12 ? pick(SAND, x, y, z) : null), 'b' + bx);
  for (const cx of [-12.4, -8.4, -4.0, 4.0, 8.4, 12.4]) sample(out, seen, 0.8, [cx - 1.6, cx + 1.6], [0, 12], [-3.6, -0.8], (x, y, z) => {
    const ad = Math.abs(x - cx), s = pick(STAT, x, y, z);
    if (ad < 1.05 && ad > 0.2 && y < 5) return s;
    if (ad < 1.35 && y >= 5 && y < 8.6) return s;
    if (ad < 0.8 && y >= 8.6 && y < 10) return s;
    if (ad < 0.55 && y >= 10 && y < 11.8 && z < -1.6) return 0xe9c98f;
    return null;
  }, 's' + cx);
  return out;
}

// Instanced voxels grouped into blocks of size BS. ctl.update(fn) moves blocks: fn(b, out:Vector3) writes a local offset.
export function voxelMesh(parent, material, vox, BS) {
  const n = vox.length, m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, n);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  const keys = new Map(), blk = new Int32Array(n), centers = [];
  vox.forEach((v, i) => {
    const k = v.p.map(a => Math.floor(a / BS)).join(',');
    if (!keys.has(k)) { keys.set(k, centers.length); centers.push({ sum: new THREE.Vector3(), n: 0, top: -1e9 }); }
    const b = keys.get(k); blk[i] = b; centers[b].sum.add(new THREE.Vector3(...v.p)); centers[b].n++; centers[b].top = Math.max(centers[b].top, v.p[1]);
    m.setColorAt(i, new THREE.Color(v.c));
  });
  centers.forEach(c => (c.c = c.sum.divideScalar(c.n)));
  const nb = centers.length, off = new Float32Array(nb * 3), tmp = new THREE.Vector3(), A = m.instanceMatrix.array;
  const shrink = 0.94;
  const ctl = {
    mesh: m, nb, centers, blk, vox, colors: m.instanceColor,
    blockOf(p) { const k = p.map(a => Math.floor(a / BS)).join(','); return keys.get(k); },
    update(fn) {
      for (let b = 0; b < nb; b++) { tmp.set(0, 0, 0); fn(b, tmp); off[b * 3] = tmp.x; off[b * 3 + 1] = tmp.y; off[b * 3 + 2] = tmp.z; }
      for (let i = 0; i < n; i++) {
        const v = vox[i], b = blk[i], s = v.s * shrink, j = i * 16;
        A[j] = s; A[j + 1] = 0; A[j + 2] = 0; A[j + 3] = 0; A[j + 4] = 0; A[j + 5] = s; A[j + 6] = 0; A[j + 7] = 0;
        A[j + 8] = 0; A[j + 9] = 0; A[j + 10] = s; A[j + 11] = 0;
        A[j + 12] = v.p[0] + off[b * 3]; A[j + 13] = v.p[1] + off[b * 3 + 1]; A[j + 14] = v.p[2] + off[b * 3 + 2]; A[j + 15] = 1;
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
  ctl.update(() => {});
  parent.add(m);
  return ctl;
}

// ---------- palm tree ----------
export function palm(kit, parent, [x, y, z], s = 1, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = ((seed * 37) % 10 - 5) * 0.03;
  const tr = kit.rod(g, [0, 0, 0], [lean * 8, 7, lean * 4], 0.28, 0x8a6a4a, { shadow: true });
  const top = new THREE.Vector3(lean * 8, 7, lean * 4);
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2 + seed;
    const leaf = kit.box(g, [3.6, 0.12, 0.9], 0x5f9a45, [0, 0, 0], { center: true });
    leaf.position.set(top.x + Math.cos(a) * 1.6, top.y - 0.3, top.z + Math.sin(a) * 1.6);
    leaf.rotation.set(0, -a, -0.45);
  }
  g.userData.top = top; return g;
}

// ---------- Nile sailing boat (felucca), front along +x ----------
export function felucca(kit, parent, color = 0xf4f1ea) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 1.0, 2.2], 0x7b5a3a, [0, -0.3, 0]);
  kit.box(g, [6, 0.2, 1.8], 0xc9a77c, [0, 0.7, 0]);
  kit.rod(g, [0.8, 0.7, 0], [0.8, 9, 0], 0.1, 0x5a4330);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-4.5, 0); sh.lineTo(0.6, 8.6); sh.lineTo(0, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), kit.mat(color, { unique: true })); sail.material.side = THREE.DoubleSide;
  sail.position.set(0.9, 1.1, 0); sail.castShadow = true; g.add(sail);
  return g;
}
