// Gasometer City helpers: follow-camera shots (pattern copied from copenhill/lib.js), annulus / sector
// extrusions for the inner buildings, and the instanced brick shell with a section-cut toggle.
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

// Vertical extrusion of an annular sector, bottom at y = 0. World angle a maps to (cos a, -sin a) in xz,
// so a in (0, PI) is the back half (z < 0).
const geoCache = new Map();
export function sectorGeo(rIn, rOut, a0, a1, h) {
  const key = [rIn, rOut, a0, a1, h].map(v => v.toFixed(3)).join();
  if (geoCache.has(key)) return geoCache.get(key);
  const s = new THREE.Shape();
  const full = Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6;
  if (full) {
    s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    if (rIn > 0.05) { const hole = new THREE.Path(); hole.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(hole); }
  } else {
    s.absarc(0, 0, rOut, a0, a1, false);
    if (rIn > 0.05) s.absarc(0, 0, rIn, a1, a0, true); else s.lineTo(0, 0);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 });
  g.rotateX(-Math.PI / 2);
  geoCache.set(key, g); return g;
}
export function sector(parent, mat, rIn, rOut, a0, a1, h, y = 0) {
  const m = new THREE.Mesh(sectorGeo(rIn, rOut, a0, a1, h), mat);
  m.position.y = y; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Brick gas-holder shell built from N instanced panels (wall, pilaster, windows, string courses, cornice, plinth).
// setCut(true) hides the panels on the +z half so we look into the drum from outside (section view).
export function brickShell(kit, parent, cx, { R = 30, H = 60, N = 32, winMat } = {}) {
  const parts = [
    { geo: new THREE.BoxGeometry(6.0, H, 1.4), mat: kit.mat(0xb0573b), loc: [[0, H / 2, 0]] },
    { geo: new THREE.BoxGeometry(1.0, H - 4, 2.1), mat: kit.mat(0x93452d), loc: [[3.0, H / 2 + 2, 0]] },
    { geo: new THREE.BoxGeometry(1.8, 7.5, 1.7), mat: winMat, loc: [[0, 15.5, 0], [0, 29.5, 0], [0, 43.5, 0]] },
    { geo: new THREE.BoxGeometry(1.3, 1.3, 1.7), mat: winMat, loc: [[0, 53.5, 0]] },
    { geo: new THREE.BoxGeometry(1.0, 1.0, 1.7), mat: kit.mat(0x7c3a26), loc: [[0, 20.2, 0], [0, 34.2, 0], [0, 48.2, 0]] },   // arch keystones
    { geo: new THREE.BoxGeometry(6.2, 0.8, 1.9), mat: kit.mat(0xe3d2b4), loc: [[0, 23.5, 0], [0, 37.5, 0]] },
    { geo: new THREE.BoxGeometry(6.4, 1.8, 2.6), mat: kit.mat(0xe3d2b4), loc: [[0, H - 0.9, 0]] },
    { geo: new THREE.BoxGeometry(6.3, 4.5, 2.1), mat: kit.mat(0x8a4330), loc: [[0, 2.25, 0]] },
  ];
  const g = new THREE.Group(); parent.add(g);
  const mats = [];
  parts.forEach(p => {
    const n = N * p.loc.length;
    const im = new THREE.InstancedMesh(p.geo, p.mat, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
    const store = []; let idx = 0;
    for (let k = 0; k < N; k++) {
      const phi = (k + 0.5) / N * Math.PI * 2;
      const Mp = new THREE.Matrix4().makeTranslation(cx, 0, 0).multiply(new THREE.Matrix4().makeRotationY(phi)).multiply(new THREE.Matrix4().makeTranslation(0, 0, R));
      for (const [lx, ly, lz] of p.loc) {
        const M = Mp.clone().multiply(new THREE.Matrix4().makeTranslation(lx, ly, lz));
        im.setMatrixAt(idx, M); store.push({ M, front: Math.cos(phi) > 0.02 }); idx++;
      }
    }
    im.instanceMatrix.needsUpdate = true; g.add(im); mats.push({ im, store });
  });
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  let cut = false;
  return {
    group: g,
    setCut(on) {
      if (on === cut) return; cut = on;
      mats.forEach(({ im, store }) => { store.forEach((s, i) => im.setMatrixAt(i, on && s.front ? zero : s.M)); im.instanceMatrix.needsUpdate = true; });
    },
  };
}
