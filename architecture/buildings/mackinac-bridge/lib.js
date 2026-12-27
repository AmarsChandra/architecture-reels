// Mackinac Bridge helpers: geometry constants, sea, follow shots, props.
// 1 unit = 3 m. The bridge runs along X: Mackinaw City (south) at -X, St. Ignace (north) at +X.
// The straits run along Z (Lake Michigan at -Z, Lake Huron at +Z).
import * as THREE from 'three';

export const XT = 193;            // main towers at x = ±XT (1,158 m main span)
export const XA = 376;            // anchorages (549 m side spans)
export const SHORE = 640;         // shorelines at x = ±SHORE
export const TH = 56;             // tower top (168 m)
export const DY = 19.6;           // road surface
export const DB = 15.7;           // truss bottom chord (truss ≈ 3.9 u ≈ 11.6 m deep)
export const DW = 6.9;            // deck width (≈ 20.7 m): truss planes at z = ±DW/2
export const LZ = 4.2;            // tower leg / main cable z
export const CABLE_LOW = DY + 1.2;

export function cableY(x) {
  const ax = Math.abs(x);
  if (ax <= XT) return CABLE_LOW + (TH + 0.4 - CABLE_LOW) * (ax / XT) ** 2;
  const u = Math.min(1, (ax - XT) / (XA - XT));
  return (TH + 0.4) + (DY + 1 - (TH + 0.4)) * u - 4 * 4 * u * (1 - u) * 0.6;
}

// light wave-dash texture for the sea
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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(120, 120); t.anisotropy = 4;
  _rip = t; return t;
}
export function sea(parent, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, map: rippleTexture() }));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.6; m.receiveShadow = true; parent.add(m); return m;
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
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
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

// solid outer-lane road strip
export function roadTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#5e6268'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 4, 128, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// open steel grating: transparent holes (alphaTest) so water shows through
export function gratingTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#3b4046';
  for (let i = 0; i < 128; i += 16) { g.fillRect(i, 0, 5, 128); }
  for (let j = 0; j < 128; j += 32) { g.fillRect(0, j, 128, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// small low-poly car (~1.5 u = 4.5 m) along +X
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.5, 0.42, 0.68], color, [0, 0.1, 0]);
  kit.box(g, [0.78, 0.32, 0.62], 0x2d3a46, [-0.1, 0.52, 0]);
  for (const dx of [0.5, -0.5]) for (const dz of [0.33, -0.33]) kit.box(g, [0.3, 0.3, 0.06], 0x1e1e1e, [dx, 0, dz]);
  parent.add(g); return g;
}
// 1950s-style car ferry with an open stern car deck (along +X)
export function ferry(kit, parent, cars) {
  const g = new THREE.Group();
  kit.box(g, [24, 2.4, 7], 0x2c3e50, [0, -1.6, 0]);
  kit.box(g, [24.2, 0.5, 7.2], 0xe8402f, [0, -1.3, 0]);
  kit.box(g, [24, 0.3, 7], 0xd8d2c4, [0, 0.8, 0]);
  kit.box(g, [10, 2.6, 6.2], 0xf4f1ea, [4, 1.1, 0]);
  kit.box(g, [10.1, 0.6, 6.3], 0x3a4f63, [4, 2.6, 0]);
  kit.box(g, [5, 1.8, 5], 0xf4f1ea, [5, 3.7, 0]);
  kit.box(g, [1.6, 3.2, 1.6], 0x2b2b2b, [3, 5.5, 0]);
  kit.box(g, [1.7, 0.6, 1.7], 0xf2b632, [3, 8.2, 0]);
  for (const s of [-1, 1]) kit.box(g, [12, 0.9, 0.25], 0xf4f1ea, [-5.5, 1.1, s * 3.4]);
  const deckCars = [];
  for (let n = 0; n < 8; n++) { const c = miniCar(kit, g, cars[n % cars.length]); c.scale.setScalar(1.3); c.position.set(-10 + (n % 4) * 2.4, 1.0, (n < 4 ? -1.3 : 1.3)); deckCars.push(c); }
  parent.add(g); g.userData.cars = deckCars; return g;
}
// low-poly gull
export function gull(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.3, 0.38, 0.42], 0xffffff, [0, 0, 0], { center: true });
  kit.box(g, [0.35, 0.12, 0.2], 0xf2b632, [0.75, 0, 0], { center: true });
  const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.2; g.add(pv); kit.box(pv, [0.55, 0.06, 1.5], 0xe9edf0, [0, 0, s * 0.75], { center: true }); pv.userData.s = s; return pv; });
  return { g, wings };
}
// irregular ice floe (flat polygon slab). Returns a Mesh; geometry centred, top at y = h/2
export function floeGeo(r, h, sides, rnd) {
  const s = new THREE.Shape();
  for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2, rr = r * (0.7 + rnd() * 0.45); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; k ? s.lineTo(x, y) : s.moveTo(x, y); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, -h / 2, 0);
  return geo;
}
// half floe (for the crack): semicircle-ish slab on the +Z side of its local origin
export function halfFloeGeo(r, h, rnd) {
  const s = new THREE.Shape(); s.moveTo(-r, 0);
  for (let k = 1; k < 6; k++) { const a = Math.PI - k / 6 * Math.PI, rr = r * (0.8 + rnd() * 0.3); s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  s.lineTo(r, 0); s.lineTo(r * 0.4, 0.4); s.lineTo(-0.1, -0.3); s.lineTo(-r * 0.5, 0.35); s.lineTo(-r, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, -h / 2, 0);
  return geo;
}
// tug boat
export function tug(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [7, 1.6, 2.8], 0x2f5d7c, [0, -1, 0]);
  kit.box(g, [3, 1.6, 2.2], 0xf4f1ea, [0.6, 0.6, 0]);
  kit.box(g, [0.7, 1.6, 0.7], 0xe8402f, [-0.6, 2.2, 0]);
  parent.add(g); return g;
}

// QA helper: logs (deduped) any overlay sprite that overlaps the caption band (42-58% of frame height)
export function bandCheck(THREE, scene, camera, tag = '') {
  const seen = new Set(), v = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), p0 = new THREE.Vector3();
  return t => {
    camera.updateMatrixWorld();
    r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld(); p0.setFromMatrixPosition(o.matrixWorld);
      const w = o.scale.x / 2, h = o.scale.y / 2, c = o.center; let minY = 9, maxY = -9, behind = false, minX = 9, maxX = -9;
      for (const [sx, sy] of [[-c.x * 2, -c.y * 2], [2 - c.x * 2, -c.y * 2], [-c.x * 2, 2 - c.y * 2], [2 - c.x * 2, 2 - c.y * 2]]) {
        v.copy(p0).addScaledVector(r, sx * w).addScaledVector(u, sy * h).project(camera); if (v.z > 1) behind = true;
        minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      if (behind || maxX < -1 || minX > 1) return;
      const top = (1 - maxY) / 2, bot = (1 - minY) / 2;
      if (bot > 0.42 && top < 0.58) { const k = (o.userData.name || '?') + '@' + Math.floor(t * 2) / 2; if (!seen.has(k)) { seen.add(k); console.error(`BAND ${tag} ${o.userData.name || '?'} t=${t.toFixed(1)} ${(top * 100).toFixed(0)}-${(bot * 100).toFixed(0)}%`); } }
    });
  };
}
