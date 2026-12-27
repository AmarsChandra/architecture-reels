// Seed Cathedral helpers. withFollow / hud / instBoxes / instCyl / instIco adapted from puente-de-la-mujer lib.js;
// the rod field, instanced crowd, expo pavilions, paper landscape and sky dome are new.
import * as THREE from 'three';

// ---- box geometry (metres): enclosure ~15 x 10 m, 10 m tall, raised 3 m; rods 7.5 m -> ~20 m overall
export const BX = 7.5, BY = 5, BZ = 5, BC = 8;      // half extents, centre height
export const ROD_L = 7.5;
export const N_RODS = 12000;                        // real pavilion: ~60,000 (reduced for render time, instanced)

// ---------- follow shots: shot.fn(t,u) -> {pos, look} ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      if (!s.noPunch) for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}
// Place a sprite at a fixed screen spot: ndc (x, y) of its anchor (sprite.center), height = frac of frame height
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
// items: [w, h, d, x, yBottom, z, rotY]
export function instBoxes(kit, parent, items, color, { shadow = true, material } = {}) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material || kit.mat(color), Math.max(1, items.length));
  items.forEach(([w, h, d, x, y, z, ry = 0], i) => { _q.setFromEuler(_e.set(0, ry, 0)); _s.set(w, h, d); _p.set(x, y + h / 2, z); im.setMatrixAt(i, _m4.compose(_p, _q, _s)); });
  im.count = items.length; im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im;
}
export function instCyl(kit, parent, items, color, { shadow = true, seg = 8, rTop = 1 } = {}) {   // [r, h, x, yBottom, z]
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(rTop, 1, 1, seg), kit.mat(color), Math.max(1, items.length));
  items.forEach(([r, h, x, y, z], i) => { _s.set(r, h, r); _p.set(x, y + h / 2, z); _q.identity(); im.setMatrixAt(i, _m4.compose(_p, _q, _s)); });
  im.count = items.length; im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im;
}
export function instIco(kit, parent, items, color) {   // [r, x, y, z]
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(color), Math.max(1, items.length));
  items.forEach(([r, x, y, z], i) => { _s.set(r, r * 1.05, r); _p.set(x, y, z); _q.identity(); im.setMatrixAt(i, _m4.compose(_p, _q, _s)); });
  im.count = items.length; im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}

// ---------- the rod field: positions on the box skin, splayed directions at the edges ----------
export function rodField(rng) {
  const r = rng(60000), rods = [];
  const faces = [ // [axis, sign, area]
    ['y', 1, 150], ['z', 1, 150], ['z', -1, 150], ['x', 1, 100], ['x', -1, 100]];
  const total = 650, sp = Math.sqrt(total / N_RODS);
  for (const [ax, sg] of faces) {
    const [ua, va] = ax === 'y' ? ['x', 'z'] : ax === 'z' ? ['x', 'y'] : ['z', 'y'];
    const H = { x: BX, y: BY, z: BZ };
    for (let u = -H[ua] + sp / 2; u < H[ua]; u += sp) for (let v = -H[va] + sp / 2; v < H[va]; v += sp) {
      const p = { x: 0, y: 0, z: 0 };
      p[ax] = sg * H[ax]; p[ua] = Math.max(-H[ua], Math.min(H[ua], u + (r() - 0.5) * sp * 0.8)); p[va] = Math.max(-H[va], Math.min(H[va], v + (r() - 0.5) * sp * 0.8));
      const q = new THREE.Vector3(p.x / BX, p.y / BY, p.z / BZ);
      const d = new THREE.Vector3(Math.sign(q.x) * Math.pow(Math.abs(q.x), 5), Math.sign(q.y) * Math.pow(Math.abs(q.y), 5), Math.sign(q.z) * Math.pow(Math.abs(q.z), 5));
      d[ax] = sg; d.x += (r() - 0.5) * 0.06; d.y += (r() - 0.5) * 0.06; d.z += (r() - 0.5) * 0.06; d.normalize();
      const pos = new THREE.Vector3(p.x, p.y + BC, p.z);
      let L = ROD_L * (0.96 + r() * 0.08);
      if (d.y < -0.05) L = Math.min(L, (pos.y - 0.5) / -d.y);
      const n = new THREE.Vector3(); n[ax] = sg;
      rods.push({ pos, dir: d, n, L, face: ax + (sg > 0 ? '+' : '-'), ph: r() * 6.28, del: r(), seed: Math.floor(r() * 6) });
    }
  }
  // shuffle so lowering InstancedMesh.count removes rods at random (give-away beat)
  for (let i = rods.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rods[i], rods[j]] = [rods[j], rods[i]]; }
  return rods;
}

// ---------- instanced crowd (body + head), positions set per frame ----------
export function instPeople(kit, parent, n, color = 0x161616) {
  const m = kit.mat(color);
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 1.25, 7), m, n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), m, n);
  body.castShadow = head.castShadow = true; parent.add(body, head);
  const api = {
    body, head, n,
    set(i, x, y, z, s = 1) {
      _q.identity(); _s.set(s, s, s);
      _p.set(x, y + 0.63 * s, z); body.setMatrixAt(i, _m4.compose(_p, _q, _s));
      _p.set(x, y + 1.5 * s, z); head.setMatrixAt(i, _m4.compose(_p, _q, _s));
    },
    hide(i) { _s.set(0, 0, 0); _p.set(0, -50, 0); _m4.compose(_p, _q.identity(), _s); body.setMatrixAt(i, _m4); head.setMatrixAt(i, _m4); },
    done() { body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true; },
  };
  return api;
}

// ---------- screen panels: instanced flat tiles with per-tile colour (flicker) ----------
export function screenPanels(parent, tiles) {   // tiles: [x, y, z, w, h, rotY]
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: true });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, Math.max(1, tiles.length));
  tiles.forEach(([x, y, z, w, h, ry], i) => { _q.setFromEuler(_e.set(0, ry, 0)); _s.set(w, h, 1); _p.set(x, y, z); im.setMatrixAt(i, _m4.compose(_p, _q, _s)); im.setColorAt(i, new THREE.Color(0x333333)); });
  parent.add(im); return im;
}
// tiles covering one face of a box: face normal along rotY (0 => +z)
export function faceTiles(cx, cz, w, d, y0, h, rotY, cols, rows, gap = 0.5) {
  const out = [], fw = (rotY % Math.PI === 0) ? w : d, off = (rotY % Math.PI === 0) ? d / 2 : w / 2;
  const nx = Math.sin(rotY), nz = Math.cos(rotY), tx = Math.cos(rotY), tz = -Math.sin(rotY);
  const tw = fw / cols, th = h / rows;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const u = -fw / 2 + (c + 0.5) * tw, y = y0 + (r + 0.5) * th;
    out.push([cx + nx * (off + 0.06) + tx * u, y, cz + nz * (off + 0.06) + tz * u, tw - gap, th - gap, rotY]);
  }
  return out;
}

// ---------- night sky dome ----------
export function skyDome(scene) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#0b1230'); gr.addColorStop(0.45, '#1d2552'); gr.addColorStop(0.62, '#3b3462'); gr.addColorStop(1, '#3b3462');
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false }));
  m.renderOrder = -5; scene.add(m); return m;
}

// ---------- folded "wrapping paper" landscape ----------
// Flaps hinge on a rectangle around the box; theta = 90deg -> standing up (wrapped), 0 -> opened & crumpled flat
export const PX = 16.5, PZ = 14;              // hinge rectangle half extents
export const PLOT = [-34, -30, 34, 32];        // x0, z0, x1, z1
export const FLAT = [5.0, 19.4, 9.5, 30.5, 8.0]; // smooth strip from Gus's finale spot toward the camera
function hash2(i, j) { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
export function paperHeight(x, z) {          // opened (theta = 0) surface height
  const dx = Math.abs(x) - PX, dz = Math.abs(z) - PZ, d = Math.max(dx, dz);
  if (d <= 0) return 0.06;
  const [fx0, fz0, fx1, fz1, fr] = FLAT, bx = fx1 - fx0, bz = fz1 - fz0;
  const kk = Math.max(0, Math.min(1, ((x - fx0) * bx + (z - fz0) * bz) / (bx * bx + bz * bz)));
  const fd = Math.hypot(x - fx0 - bx * kk, z - fz0 - bz * kk) / fr, fe = Math.max(0, Math.min(1, (fd - 0.5) / 0.5)), flat = fe * fe * (3 - 2 * fe);
  const cr = (hash2(Math.round(x / 2.6), Math.round(z / 2.6)) - 0.3) * Math.min(1, d / 4) * 2.0 * flat;
  const dg = Math.max(Math.abs(FLAT[0]) - PX, Math.abs(FLAT[1]) - PZ);
  return Math.max(0.06, 0.06 + (d + (dg - d) * (1 - flat)) * 0.09 + cr);
}
export function paperSheet(kit, parent, cell = 2.6) {
  const [x0, z0, x1, z1] = PLOT, nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
  const verts = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) verts.push([x0 + i * cell, z0 + j * cell]);
  const id = (i, j) => i * (nz + 1) + j, tris = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if ((i + j) % 2) tris.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1));
    else tris.push(id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
  }
  const pos = new Float32Array(tris.length * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const col = new Float32Array(tris.length * 3);
  for (let t = 0; t < tris.length / 3; t++) { const sh = 0.86 + 0.14 * hash2(t, 7); for (let v = 0; v < 3; v++) { col[(t * 3 + v) * 3] = sh; col[(t * 3 + v) * 3 + 1] = sh * 0.985; col[(t * 3 + v) * 3 + 2] = sh * 0.95; } }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xf7f3ea, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true; parent.add(m);
  const P = verts.map(([x, z]) => { const dx = Math.abs(x) - PX, dz = Math.abs(z) - PZ; const d = Math.max(dx, dz);
    const alongX = dx >= dz; const hinge = alongX ? [Math.sign(x) * PX, z] : [x, Math.sign(z) * PZ];
    return { x, z, d: Math.max(0, d), alongX, hinge, h: paperHeight(x, z) }; });
  let lastK = -1;
  m.userData.open = k => {            // k: 0 wrapped (standing) .. 1 opened
    if (Math.abs(k - lastK) < 1e-4) return; lastK = k;
    const th = (1 - k) * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
    tris.forEach((vi, n) => {
      const v = P[vi]; let x, y, z;
      if (v.d <= 0) { x = v.x; y = v.h; z = v.z; }
      else {
        const dirX = v.alongX ? Math.sign(v.x) : 0, dirZ = v.alongX ? 0 : Math.sign(v.z);
        x = v.hinge[0] + dirX * v.d * c; z = v.hinge[1] + dirZ * v.d * c; y = v.d * s + v.h * k * k;
      }
      pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z;
    });
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  m.userData.open(1);
  return m;
}
