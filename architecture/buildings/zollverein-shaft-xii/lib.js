// Zollverein Shaft XII helpers: follow-camera shots (pattern from vienna-gasometers/lib.js), steel-grid facade
// textures (brick or white massing), facade boxes with per-face UV scaling, and oriented girders.
import * as THREE from 'three';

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

// Steel-framework facade: 4x4 panels per tile, brick courses, one ribbon of windows.
export function facadeTex({ base, course, steel, glass, mull }) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = course;
  for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 256, 2);
  // window ribbon (second row of panels)
  for (let x = 0; x < 256; x += 64) {
    g.fillStyle = glass; g.fillRect(x + 6, 70, 52, 52);
    g.fillStyle = mull; g.fillRect(x + 30, 70, 4, 52); g.fillRect(x + 6, 94, 52, 4);
  }
  // small windows in the bottom row, every other panel
  for (let x = 0; x < 256; x += 128) { g.fillStyle = glass; g.fillRect(x + 20, 200, 24, 34); }
  g.fillStyle = steel;
  for (let k = 0; k <= 256; k += 64) { g.fillRect(k - 4, 0, 8, 256); g.fillRect(0, k - 4, 256, 8); }
  for (let k = 32; k < 256; k += 64) g.fillRect(0, k - 2, 256, 4);   // light intermediate rails
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// Box whose UVs are scaled so the texture tiles every `tile` metres on every face.
export function facadeGeo(w, h, d, tile = 14) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  uv.needsUpdate = true; return g;
}

// Box stretched from a to b (local Y along the segment), cross-section w x d.
export function girder(parent, a, b, w, d, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const geo = new THREE.BoxGeometry(w, 1, d); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true;
  m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.scale.set(1, len, 1); m.userData.len = len; parent.add(m); return m;
}

// Five-point star mesh (gold), lying in the XY plane.
export function starMesh(r, material) {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; k ? s.lineTo(x, y) : s.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.3, bevelEnabled: false }); g.translate(0, 0, -r * 0.15);
  const m = new THREE.Mesh(g, material); m.castShadow = true; return m;
}
