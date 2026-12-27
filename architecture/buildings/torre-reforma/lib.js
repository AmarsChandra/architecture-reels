// Torre Reforma helpers: follow shots, camera shake, triangular prisms, a windowed city, the old mansion.
import * as THREE from 'three';

// Adds shots with fn(t, u) -> {pos, look} (copied from morpheus-hotel/lib.js), plus an optional
// camera shake (shake(t) -> amplitude in metres) applied after every shot.
export function withFollow(dir, shake = () => 0, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    const a = shake(t);
    if (a > 0) {
      dir.cam.position.x += a * Math.sin(t * 53.1); dir.cam.position.y += a * 0.7 * Math.sin(t * 41.7 + 1.3);
      dir.cam.rotation.z += a * 0.004 * Math.sin(t * 37.3);
    }
    dir.cam.updateMatrixWorld(); post(t);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Vertical prism from a plan polygon [[x,z],...], base at y=0, height h
export function prismGeo(pts, h) {
  const sh = new THREE.Shape();
  pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}
// shrink a polygon toward its centroid by d metres (approximately)
export function inset(pts, d) {
  const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  return pts.map(([x, z]) => { const dx = x - c[0], dz = z - c[1], l = Math.hypot(dx, dz); return [x - dx / l * d, z - dz / l * d]; });
}

// window-grid facade texture shared by the city
let _winTex = null;
function winTex() {
  if (_winTex) return _winTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#5d7488'; g.fillRect(10, 14, 44, 30);
  g.fillStyle = '#8aa3b8'; g.fillRect(10, 14, 44, 8);
  _winTex = new THREE.CanvasTexture(c); _winTex.colorSpace = THREE.SRGBColorSpace;
  _winTex.wrapS = _winTex.wrapT = THREE.RepeatWrapping; return _winTex;
}
// City blocks with window grids. avoid(x,z,r) -> true to skip a cell. Returns [{m, x, z, front}]
export function city(scene, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 3, minH = 12, maxH = 90, nearMax = 50, nearR = 320, avoid = () => false, groups }) {
  const r = rng(seed), out = [];
  const cols = [0xe9dfd0, 0xd6cfc4, 0xc9d0d6, 0xe8d2bc, 0xd9c7b0, 0xbfc8cf];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    if (r() > 0.85) continue;
    const w = cell * (0.55 + r() * 0.3), d = cell * (0.55 + r() * 0.3), cx = x + cell / 2, cz = z + cell / 2;
    if (avoid(cx, cz, Math.max(w, d) / 2)) continue;
    const near = Math.hypot(cx, cz) < nearR;
    const h = minH + Math.pow(r(), 1.8) * ((near ? nearMax : maxH) - minH);
    const t = winTex().clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 3.6)));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: cols[Math.floor(r() * cols.length)], map: t, roughness: 0.85 }));
    m.position.set(cx, h / 2, cz); m.castShadow = m.receiveShadow = true;
    (cz > 0 ? groups.front : groups.back).add(m);
    kit.box(m, [w + 0.6, 0.8, d + 0.6], 0xb9b2a6, [0, h / 2, 0]);            // roof parapet
    if (r() < 0.5) kit.box(m, [w * 0.3, 2.5, d * 0.3], 0xa9a296, [w * 0.1, h / 2, -d * 0.1]);
    out.push({ m, x: cx, z: cz, h, y0: h / 2 });
  }
  return out;
}

// 1920s mansion: two storeys, flat roof with balustrade. Origin at ground centre, front faces +z.
export function mansion(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const W = 16, D = 10, H1 = 4.6, cream = 0xeadcbc, trim = 0xf7f1e3, dark = 0x3d4f5f;
  kit.box(g, [W + 0.8, 0.8, D + 0.8], 0xbfae8e, [0, 0, 0]);                 // plinth
  kit.box(g, [W, H1 * 2, D], cream, [0, 0.8, 0]);
  kit.box(g, [W + 0.5, 0.5, D + 0.5], trim, [0, 0.8 + H1, 0]);              // string course
  kit.box(g, [W + 0.9, 0.7, D + 0.9], trim, [0, 0.8 + H1 * 2, 0]);          // cornice
  const top = 0.8 + H1 * 2 + 0.7;
  for (let x = -W / 2; x <= W / 2 + 0.01; x += 1) for (const z of [D / 2 + 0.2, -D / 2 - 0.2]) kit.box(g, [0.25, 0.9, 0.25], trim, [x, top, z]);
  for (let z = -D / 2; z <= D / 2 + 0.01; z += 1) for (const x of [W / 2 + 0.2, -W / 2 - 0.2]) kit.box(g, [0.25, 0.9, 0.25], trim, [x, top, z]);
  for (const z of [D / 2 + 0.2, -D / 2 - 0.2]) kit.box(g, [W + 0.6, 0.25, 0.4], trim, [0, top + 0.9, z]);
  for (const x of [W / 2 + 0.2, -W / 2 - 0.2]) kit.box(g, [0.4, 0.25, D + 0.6], trim, [x, top + 0.9, 0]);
  kit.box(g, [3.4, 2.2, 3.4], cream, [W / 2 - 3, top, -1]);                  // little roof pavilion
  kit.box(g, [3.8, 0.4, 3.8], 0xb5553f, [W / 2 - 3, top + 2.2, -1]);
  for (const fl of [0, 1]) for (let i = 0; i < 5; i++) {
    const x = -W / 2 + 1.9 + i * 3.05, y = 0.8 + fl * H1 + 1.0;
    if (fl === 0 && i === 2) { kit.box(g, [2.2, 3.4, 0.3], 0x6b4a32, [x, 0.8, D / 2 + 0.05]); kit.box(g, [3, 0.4, 1.6], trim, [x, 4.2, D / 2 + 0.7]); continue; }
    kit.box(g, [1.7, 2.5, 0.25], trim, [x, y - 0.2, D / 2 + 0.05]);
    kit.box(g, [1.3, 2.1, 0.3], dark, [x, y, D / 2 + 0.08], { roughness: 0.3 });
    kit.box(g, [0.25, 2.5, 1.7], trim, [W / 2 + 0.05, y - 0.2, -D / 2 + 1.6 + (i % 3) * 3.4]);
    kit.box(g, [0.3, 2.1, 1.3], dark, [W / 2 + 0.08, y, -D / 2 + 1.6 + (i % 3) * 3.4], { roughness: 0.3 });
    kit.box(g, [0.25, 2.5, 1.7], trim, [-W / 2 - 0.05, y - 0.2, -D / 2 + 1.6 + (i % 3) * 3.4]);
    kit.box(g, [0.3, 2.1, 1.3], dark, [-W / 2 - 0.08, y, -D / 2 + 1.6 + (i % 3) * 3.4], { roughness: 0.3 });
  }
  g.userData.roofY = top;
  return g;
}
