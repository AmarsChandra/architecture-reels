// Erasmus Bridge helpers. withFollow / movRod / setRod / rain adapted from the afsluitdijk lib,
// overlayGuard from abu-simbel-relocation, rippleTexture / chop from akashi-kaikyo-bridge, arrow from 56-leonard.
// Window-textured city, ships, swan and road texture are new.
import * as THREE from 'three';

// ---------- follow shots: shot.fn(t, u) -> {pos, look}; post hooks run after the camera is placed ----------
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
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- overlay guard: keep labels/bubbles out of the caption band (42–58% of height) and off each other ----------
// Guarded sprites have userData.anchor (world Vector3) or userData.hud = [ndcX, ndcY, dist].
export function overlayGuard(camera, sprites, { band = 0.16, margin = 0.04 } = {}) {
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
      if (hits(y0, y1)) {
        const up = band + margin - y0, dn = -band - margin - y1;
        dy = (yc >= 0 && y1 + up < 0.95) || y0 + dn < -0.95 ? up : dn;
      }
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

// ---------- rods with movable ends ----------
const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6); rodGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function movRod(parent, material, radius, cast = true) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = cast; m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]); const d = _b.sub(_a), len = d.length() * k;
  m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r); m.visible = len > 0.01;
}

// ---------- rain streaks around the camera ----------
export function rain(parent, n, rng, spread = 40) {
  const geo = new THREE.BoxGeometry(0.05, 2.6, 0.05);
  const mat = new THREE.MeshBasicMaterial({ color: 0xe6eef5, transparent: true, opacity: 0.6, fog: false });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; parent.add(im);
  const r = rng(99), seeds = Array.from({ length: n }, () => [r() * 2 - 1, r(), r() * 2 - 1, 38 + r() * 18]);
  const o = new THREE.Object3D();
  im.userData.update = (t, c, k) => {
    im.visible = k > 0.02; if (!im.visible) return;
    seeds.forEach(([sx, sy, sz, v], i) => {
      const y = 25 - ((sy * 50 + t * v) % 50);
      o.position.set(c.x + sx * spread, c.y + y, c.z + sz * spread); o.rotation.set(0.0, 0, 0.32);
      o.scale.setScalar(i < n * k ? 1 : 0.0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---------- water ----------
let _rip = null;
export function rippleTexture() {
  if (_rip) return _rip;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e9f1f5'; g.fillRect(0, 0, 256, 256);
  let seed = 23; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 170; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(140,168,186,0.6)'; g.lineWidth = 2 + r() * 3; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 70); t.anisotropy = 4;
  _rip = t; return t;
}
export function chop(parent, color, size = 160, segs = 52) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.6) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
      a[i + 1] = e * amp * (Math.sin(x * 0.27 + t * 2.3) * 0.55 + Math.sin(z * 0.37 - t * 2.9 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.6 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// ---------- window-textured city ----------
function windowTexture(base, win) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  g.fillStyle = win; for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) g.fillRect(6 + x * 32, 8 + y * 32, 20, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let _cityMats = null;
export function cityMats() {
  if (_cityMats) return _cityMats;
  _cityMats = [['#c9cfd6', '#6f8aa3'], ['#d8cbb8', '#5f7a92'], ['#b9c2cc', '#4f6a84'], ['#e3ddd2', '#7a93aa'], ['#a9b4bf', '#40576e']]
    .map(([b, w]) => new THREE.MeshStandardMaterial({ map: windowTexture(b, w), roughness: 0.85 }));
  return _cityMats;
}
// box with UVs scaled so one window texel-tile ≈ 4 x 3 units
export function texBox(parent, w, h, d, material, [x, y, z]) {
  const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v, [fw, fh] = dims[f];
    if (!fw) { uv.setXY(i, 0.01, 0.01); continue; }
    uv.setXY(i, uv.getX(i) * fw / 8, uv.getY(i) * fh / 6);
  }
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true;
  m.position.set(x, y + h / 2, z); parent.add(m); return m;
}
export function cityBlock(parent, [x0, z0, x1, z1], rng, { minH = 8, maxH = 40, cell = 20, fill = 0.8, y = 0, skip = () => false } = {}) {
  const out = [], mats = cityMats();
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    if (rng() > fill) continue;
    const w = cell * (0.55 + rng() * 0.3), d = cell * (0.55 + rng() * 0.3), h = minH + Math.pow(rng(), 2.2) * (maxH - minH);
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz)) continue;
    const m = texBox(parent, w, h, d, mats[Math.floor(rng() * mats.length)], [cx, y, cz]);
    out.push({ m, x: cx, z: cz, w, d, h });
  }
  return out;
}

// ---------- force arrow (points along local +x, tip at origin) ----------
export function arrow(kit, parent, color = 0xe8402f, len = 5, r = 0.35) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.45, unique: true });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = -len / 2 - r * 3.4;
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.9, r * 6.8, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = -r * 3.4;
  g.add(shaft, head); g.userData.mat = m; return g;
}
// point an arrow group so it ends at `tip` coming from direction `dir` (unit vector of travel)
export function aimArrow(g, tip, dir) {
  g.position.copy(tip); g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());
}

// ---------- vessels (all point along +x) ----------
const CONT = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xf4f1ea, 0x9b7fd1, 0x3f8f8a];
export function barge(kit, parent, L = 40, hull = 0x2f3f4f, seed = 1) {
  const g = new THREE.Group(), W = 6;
  kit.box(g, [L, 2.2, W], hull, [0, -1.2, 0]);
  kit.box(g, [L + 0.1, 0.35, W + 0.1], 0xb0413e, [0, -1.3, 0]);
  const bow = kit.box(g, [W * 0.72, 2.2, W * 0.72], hull, [L / 2, -1.2, 0]); bow.rotation.y = Math.PI / 4;
  let s = seed;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { s = (s * 16807) % 2147483647; const lay = 1 + (s % 3);
    for (let l = 0; l < lay; l++) kit.box(g, [L * 0.085, 1.25, W * 0.42], CONT[(s + l * 3 + j) % CONT.length], [-L * 0.32 + i * L * 0.095, 1.0 + l * 1.3, (j - 0.5) * W * 0.47]); }
  kit.box(g, [3.2, 4.2, W * 0.85], 0xf4f1ea, [-L * 0.45, 1.0, 0]);
  kit.box(g, [3.3, 0.8, W * 0.9], 0x34495e, [-L * 0.45, 4.2, 0]);
  parent.add(g); return g;
}
// tall ship: hull + three masts with square sails; masts reach ~y=mastH
export function tallShip(kit, parent, L = 34, mastH = 26) {
  const g = new THREE.Group(), W = 6;
  kit.box(g, [L, 3.2, W], 0x3b2a22, [0, -1.6, 0]);
  kit.box(g, [L + 0.1, 0.5, W + 0.1], 0xf2f0e8, [0, 0.9, 0]);
  const bow = kit.box(g, [W * 0.72, 3.2, W * 0.72], 0x3b2a22, [L / 2, -1.6, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [8, 0.3, 0.3], 0x6b4a32, [L / 2 + 5, 2.4, 0]).rotation.z = 0.25;          // bowsprit
  kit.box(g, [6, 2, W * 0.8], 0x8a5a3a, [-L * 0.38, 1.6, 0]);
  const sailM = kit.mat(0xfbf7ec), mastM = 0x6b4a32;
  [-L * 0.22, L * 0.05, L * 0.3].forEach((x, n) => {
    const h = mastH * (n === 1 ? 1 : 0.88);
    kit.box(g, [0.5, h, 0.5], mastM, [x, 1, 0]);
    for (let k = 0; k < 3; k++) {
      const y = 1 + h * (0.3 + k * 0.23), sw = W * (1.55 - k * 0.3);
      kit.box(g, [0.25, 0.25, sw + 1], mastM, [x, y + h * 0.19, 0]);
      const s = kit.box(g, [0.18, h * 0.18, sw], 0, [x + 0.3, y, 0], { material: sailM }); s.castShadow = true;
    }
    kit.box(g, [0.1, 0.1, 0.1], 0xe8402f, [x, 1 + h, 0]);
    const flag = kit.box(g, [1.6, 0.8, 0.08], 0xe8402f, [x - 0.8, h + 0.3, 0]);
  });
  parent.add(g); return g;
}
export function tug(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group();
  kit.box(g, [9, 1.6, 3.4], color, [0, -0.7, 0]);
  kit.box(g, [3.2, 2.2, 2.8], 0xf4f1ea, [-0.6, 0.9, 0]);
  kit.box(g, [3.3, 0.5, 2.9], 0x2d3a46, [-0.6, 2.3, 0]);
  const wake = kit.box(g, [12, 0.05, 2.4], 0xf2f8fb, [-10, -0.65, 0]); wake.castShadow = false;
  parent.add(g); return g;
}
// low-poly mute swan facing +x, neck in an S-bend
export function swan(kit, parent, s = 1) {
  const g = new THREE.Group(); const W = kit.mat(0xfbfbf7), O = kit.mat(0xf08a2c), K = kit.mat(0x1d1d1d);
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), W); body.scale.set(2.2, 0.9, 1.15); body.position.y = 0.5; body.castShadow = true; g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 6), W); tail.rotation.z = Math.PI / 2 + 0.5; tail.position.set(-2.2, 0.95, 0); g.add(tail);
  for (const side of [1, -1]) { const w = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), W); w.scale.set(1.8, 0.55, 0.5); w.position.set(-0.3, 1.05, 0.75 * side); w.rotation.z = 0.25; g.add(w); }
  const pts = [[1.6, 0.9], [2.3, 1.9], [2.1, 3.1], [1.7, 4.0], [2.1, 4.7]];
  for (let i = 0; i < pts.length - 1; i++) {
    const A = new THREE.Vector3(pts[i][0], pts[i][1], 0), B = new THREE.Vector3(pts[i + 1][0], pts[i + 1][1], 0);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.28 - i * 0.02, 0.32 - i * 0.02, A.distanceTo(B) + 0.25, 7), W);
    seg.position.copy(A).add(B).multiplyScalar(0.5); seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); seg.castShadow = true; g.add(seg);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), W); head.position.set(2.2, 4.85, 0); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.75, 6), O); beak.rotation.z = -Math.PI / 2; beak.position.set(2.75, 4.75, 0); g.add(beak);
  for (const side of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), K); e.position.set(2.4, 4.98, 0.3 * side); g.add(e); }
  g.scale.setScalar(s); parent.add(g); return g;
}

export function roadTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5d6268'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#b55c4c'; g.fillRect(0, 0, 30, 256); g.fillRect(226, 0, 30, 256);          // red cycle paths
  g.fillStyle = '#c9c4ba'; g.fillRect(30, 0, 8, 256); g.fillRect(218, 0, 8, 256);
  g.fillStyle = '#f4f4f0';
  for (const x of [80, 176]) for (let y = 0; y < 256; y += 64) g.fillRect(x - 2, y, 4, 34);
  g.fillRect(126, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
