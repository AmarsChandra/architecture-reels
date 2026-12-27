// Golden Gate Bridge helpers: geometry constants, terrain, water, follow shots, props.
// 1 unit = 3 m. The bridge runs along X: San Francisco (south) at -X, Marin (north) at +X.
// The strait runs along Z: Pacific at -Z, the Bay at +Z.
import * as THREE from 'three';

export const XT = 213.5;           // towers at x = ±XT (4,200 ft main span)
export const XA = 327;             // anchorages at x = ±XA (1,125 ft side spans)
export const SF_SHORE = -325;      // south tower stands 1,100 ft (≈112 u) out from the SF shore
export const MARIN_SHORE = 228;
export const TH = 75.8;            // tower top (746 ft)
export const DY = 24;              // road surface
export const DB = 21.6;            // deck underside (≈ 220 ft clearance)
export const DW = 10;              // deck width (z = ±5)
export const LZ = 6.2;             // tower leg centre z
export const CZ = 5.6;             // main cable z
export const CABLE_LOW = 26;       // cable at mid-span

// main cable height at x (both sides symmetric)
export function cableY(x) {
  const ax = Math.abs(x);
  if (ax <= XT) return CABLE_LOW + (TH + 0.6 - CABLE_LOW) * (ax / XT) ** 2;
  const u = Math.min(1, (ax - XT) / (XA - XT));
  return (TH + 0.6) + (DY + 2 - (TH + 0.6)) * u - 7 * 4 * u * (1 - u) * 0.6;
}

const sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export function height(x, z) {
  let h;
  if (x < 0) {
    // San Francisco: low shore (Fort Point / Crissy Field) then the Presidio bluff
    const d = SF_SHORE - x;                         // >0 on land
    h = -16 + 19 * sm(-30, 4, d);                   // seabed -> shore at y≈3
    h += 23 * sm(70, 135, d) * (0.85 + 0.15 * Math.sin(z / 45));
    h += 3 * sm(130, 200, d) * Math.sin(x / 33 + z / 27);
  } else {
    // Marin Headlands: steep green hills straight out of the water
    const d = x - MARIN_SHORE;
    h = -16 + 20 * sm(-30, 3, d);
    h += 62 * sm(0, 150, d) * (0.75 + 0.25 * Math.sin(z / 70 + 1.2)) + 8 * Math.sin(z / 31) * sm(10, 90, d);
    if (Math.abs(z) < 11 && d > 0) h = Math.min(h, DY - 0.3 + 0.08 * Math.max(0, Math.abs(z) - 6) * 6);   // road cut
  }
  return h;
}
export function terrain(kit, parent) {
  const geo = new THREE.PlaneGeometry(2600, 2200, 210, 180); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z)); }
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const GREEN = [0x8fbf64, 0x7aad55, 0x9cc274, 0x6e9e4c].map(h => new THREE.Color(h));
  const DRY = [0xd6c98a, 0xc9b977, 0xb9a868].map(h => new THREE.Color(h));
  const ROCK = [0xb59f86, 0xa58e74].map(h => new THREE.Color(h));
  const SAND = new THREE.Color(0xe8d9b0), BED = new THREE.Color(0x5d8fa6), LAWN = new THREE.Color(0x9ccf7a);
  for (let f = 0; f < pos.count; f += 3) {
    const ny = n.getY(f), y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 14), Math.floor((z + 3000) / 14));
    if (y < -1.5) c.copy(BED);
    else if (y < 1.6) c.copy(SAND);
    else if (ny < 0.7) c.copy(ROCK[Math.floor(hh * 2)]);
    else if (x > 0) c.copy(hh > 0.55 ? DRY[Math.floor(hh * 3) % 3] : GREEN[Math.floor(hh * 4)]);
    else c.copy(y < 8 ? LAWN : GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// sea plane with a round hole at (hx, hz) so the cofferdam can be pumped dry
export function seaWithHole(kit, parent, color, hx, hz, r, y = -0.6) {
  const s = new THREE.Shape(); s.moveTo(-3000, -3000); s.lineTo(3000, -3000); s.lineTo(3000, 3000); s.lineTo(-3000, 3000); s.lineTo(-3000, -3000);
  const hole = new THREE.Path(); hole.absarc(hx, -hz, r, 0, Math.PI * 2, true); s.holes.push(hole);
  const geo = new THREE.ShapeGeometry(s, 48); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, map: rippleTexture() })); m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
}
// light wave-dash texture for the sea (ShapeGeometry UVs are world units, so repeat sets the tile size)
let _rip = null;
export function rippleTexture() {
  if (_rip) return _rip;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#eef3f6'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 150; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(150,175,190,0.55)'; g.lineWidth = 2 + r() * 3; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 40, 1 / 40); t.anisotropy = 4;
  _rip = t; return t;
}

// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.9, flow = 0) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);   // fade to flat at the rim
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * (2.8 + flow) + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: fn(t, u) -> {pos, look}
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
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(m.scale.x, Math.max(len, 1e-3), m.scale.z);
}

export function roadTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5b6066'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, 256, 18); g.fillRect(0, 238, 256, 18);   // sidewalks
  g.fillStyle = '#f2c14e'; g.fillRect(0, 125, 256, 6);
  g.fillStyle = '#f4f4f0';
  for (const y of [52, 90, 166, 204]) for (let x = 0; x < 256; x += 64) g.fillRect(x, y, 34, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1b1b1b' : '#f5c518'; g.fillRect(0, i * 32, 64, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
}

// small low-poly car (~1.5 u = 4.5 m) along +X
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.5, 0.42, 0.68], color, [0, 0.1, 0]);
  kit.box(g, [0.78, 0.32, 0.62], 0x2d3a46, [-0.1, 0.52, 0]);
  parent.add(g); return g;
}
export function ferry(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [20, 2.2, 6], 0xf4f1ea, [0, -1.2, 0]);
  kit.box(g, [20.2, 0.5, 6.2], 0x2f6b4f, [0, -1.0, 0]);
  kit.box(g, [14, 2.2, 5.2], 0xf4f1ea, [0, 1.0, 0]);
  kit.box(g, [14.1, 0.7, 5.3], 0x3a4f63, [0, 2.0, 0]);
  kit.box(g, [6, 1.8, 4.2], 0xf4f1ea, [0, 3.2, 0]);
  kit.box(g, [1.4, 3.4, 1.4], 0x2b2b2b, [-1, 4.6, 0]);
  kit.box(g, [1.5, 0.6, 1.5], 0xe8402f, [-1, 7.4, 0]);
  parent.add(g); return g;
}
export function warship(kit, parent) {
  const g = new THREE.Group(), C = 0x7f8890, D = 0x5f676f;
  kit.box(g, [44, 3.4, 7], C, [0, -2.2, 0]);
  const bow = kit.box(g, [6, 3.4, 4.95], C, [22, -2.2, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [16, 3, 5.4], C, [-2, 1.2, 0]);
  kit.box(g, [7, 3, 4.4], D, [-2, 4.2, 0]);
  kit.box(g, [1.2, 9, 1.2], D, [-2, 7.2, 0]);
  kit.box(g, [3.2, 0.4, 0.4], D, [-2, 14, 0]);
  for (const x of [11, 15]) { kit.box(g, [3, 1.6, 3], D, [x, 1.2, 0]); kit.rod(g, [x + 1, 2.0, 0], [x + 6, 2.6, 0], 0.22, D); }
  kit.box(g, [2.2, 2.8, 2.2], 0x4b5259, [-9, 4.2, 0]);
  parent.add(g); return g;
}
export function sailboat(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [5, 1, 1.8], color, [0, -0.6, 0]);
  kit.rod(g, [0, 0, 0], [0, 7, 0], 0.08, 0x444444);
  const sail = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.5, 3), kit.mat(0xfbf8f0)); sail.scale.z = 0.12; sail.position.set(-1.2, 3.6, 0); sail.castShadow = true; g.add(sail);
  parent.add(g); return g;
}
