// Odeillo helpers. instBoxes / puffs / withFollow / placeHud / wgeo / wbox copied from caral-peru/lib.js (not imported);
// mirror-facet, grass, window, stone and popcorn helpers are new.
import * as THREE from 'three';

export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), opacity = 1, emissive = 0x000000 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, emissive });
  const m = new THREE.InstancedMesh(geo, mt, n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
  const o = new THREE.Object3D();
  m.userData.update = (t, fn) => {
    let k = 0;
    for (let i = 0; i < n; i++) {
      const r = fn(i, t); if (!r) continue;
      o.position.set(r[0], r[1], r[2]); o.rotation.set(i * 1.7 + t * 0.6, i * 0.9 + t * 0.4, 0); o.scale.setScalar(Math.max(0.001, r[3])); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// Follow shots: fn(t, u) -> {pos, look}; fov + punches honoured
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
    dir.cam.updateMatrixWorld();
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`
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

// Box with UVs in world metres / tile
const _bcache = new Map();
export function wgeo(w, h, d, tile = 4) {
  const key = [w, h, d, tile].map(v => v.toFixed(3)).join();
  if (_bcache.has(key)) return _bcache.get(key);
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile);
  }
  _bcache.set(key, g); return g;
}
export function wbox(parent, [w, h, d], material, [x, y, z] = [0, 0, 0], tile = 4) {
  const m = new THREE.Mesh(wgeo(w, h, d, tile), material); m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Re-aim a unit rod (CylinderGeometry translated so it runs 0..1 along +y) between two points
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function aimRod(m, A, B, k = 1) {
  _d.subVectors(B, A); const len = _d.length();
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, _d.normalize());
  m.scale.y = Math.max(1e-3, len * k); m.visible = k > 0.002;
}
export function beamRod(parent, radius, material) {
  const g = new THREE.CylinderGeometry(radius, radius, 1, 8, 1, true); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; parent.add(m); return m;
}

// ---------- canvas textures ----------
const mkTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const R0 = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// mirror panel made of n x m small facets reflecting sky
export function facetTex(nx = 3, ny = 3, seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#3c4650'; g.fillRect(0, 0, 256, 256);
  const w = 256 / nx, h = 256 / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const v = r();
    const gr = g.createLinearGradient(i * w, j * h, i * w + w, j * h + h);
    gr.addColorStop(0, `rgb(${200 + v * 40 | 0},${222 + v * 25 | 0},${240})`); gr.addColorStop(0.55, `rgb(${150 + v * 50 | 0},${185 + v * 40 | 0},${215 + v * 25 | 0})`); gr.addColorStop(1, `rgb(${235},${242},${250})`);
    g.fillStyle = gr; g.fillRect(i * w + 3, j * h + 3, w - 6, h - 6);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(i * w + 6, j * h + 6, w * 0.25, 3);
  }
  return mkTex(c);
}
// back of a heliostat: steel truss lattice
export function trussTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#9aa1a8'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#5c636b'; g.lineWidth = 9;
  for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
  g.lineWidth = 5; for (let k = -256; k < 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.25)'; for (let k = 0; k <= 256; k += 64) g.fillRect(k - 2, 0, 2, 256);
  return mkTex(c);
}
// mountain meadow: grass with flowers and stones
export function grassTex(seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#8fae5c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${100 + r() * 60},${130 + r() * 50},${60 + r() * 30},0.35)`; g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 60, 0, 7); g.fill(); }
  for (let i = 0; i < 5000; i++) { const d = r(); g.fillStyle = d < 0.5 ? `rgba(70,100,40,${0.3 + r() * 0.5})` : d < 0.9 ? `rgba(190,210,120,${0.3 + r() * 0.4})` : d < 0.95 ? 'rgba(250,240,120,0.9)' : 'rgba(240,240,250,0.9)'; const z = 1.5 + r() * 3; g.fillRect(r() * 512, r() * 512, z, z * 1.6); }
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, s = 3 + r() * 6; g.fillStyle = `rgb(${150 + r() * 50},${145 + r() * 45},${135 + r() * 40})`; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  return mkTex(c);
}
// granite / dry stone wall
export function stoneTex(seed = 3, base = [170, 160, 148]) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#4a4540'; g.fillRect(0, 0, 256, 256);
  let y = 0;
  while (y < 256) {
    const h = 18 + r() * 16; let x = -r() * 30;
    while (x < 256) {
      const w = 22 + r() * 36, v = (r() - 0.5) * 50;
      g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.9 | 0})`;
      g.beginPath(); g.roundRect(x + 2.5, y + 2.5, w - 5, Math.min(h, 256 - y) - 5, 5); g.fill();
      x += w;
    }
    y += h;
  }
  return mkTex(c);
}
// concrete building facade with window bands (one storey per 64 px row)
export function facadeTex(floors = 2, cols = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e4ded2'; g.fillRect(0, 0, 256, 256);
  const fh = 256 / floors, cw = 256 / cols;
  for (let j = 0; j < floors; j++) {
    g.fillStyle = '#c9c1b2'; g.fillRect(0, j * fh, 256, 6);
    for (let i = 0; i < cols; i++) { g.fillStyle = '#3d5466'; g.fillRect(i * cw + cw * 0.15, j * fh + fh * 0.3, cw * 0.7, fh * 0.45); g.fillStyle = 'rgba(200,230,250,0.45)'; g.fillRect(i * cw + cw * 0.15, j * fh + fh * 0.3, cw * 0.25, fh * 0.45); }
  }
  return mkTex(c);
}
// slate roof tiles
export function slateTex(seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#3e4248'; g.fillRect(0, 0, 128, 128);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { const v = (r() - 0.5) * 30; g.fillStyle = `rgb(${70 + v | 0},${74 + v | 0},${82 + v | 0})`; g.fillRect(i * 16 + (j % 2) * 8 + 1, j * 16 + 1, 14, 14); }
  return mkTex(c);
}
