// Munich Olympic roof helpers: parametric saddle (hypar) chains, net lines, panels, edge tubes, rods between points.
import * as THREE from 'three';

// a chain of N saddle patches. plan(U, v) -> [x, z]; corner heights alternate so every patch is anticlastic.
export function makeChain({ N, plan, hIn, hOut, fIn, fOut, sag = 2.5 }) {
  const ch = { N, plan, hIn, hOut, fIn, fOut };
  // k: 0 = flat sagging net, 1 = saddle; flap: wind ripple amplitude (flat state only)
  ch.h = (U, v, k = 1, t = 0, flap = 0) => {
    const j = Math.min(N - 1, Math.max(0, Math.floor(U))), u = U - j;
    const s = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const hs = (1 - u) * (1 - v) * hIn(j) + u * (1 - v) * hIn(j + 1) + u * v * hOut(j + 1) + (1 - u) * v * hOut(j) - sag * s;
    if (k >= 1) return hs;
    const hf = fIn + (fOut - fIn) * v - 9 * s + flap * s * (2.6 * Math.sin(t * 4.2 + U * 2.3 + v * 3) + 1.2 * Math.sin(t * 7.1 - U * 4));
    return hf + (hs - hf) * k;
  };
  ch.p = (U, v, k = 1, t = 0, flap = 0) => { const [x, z] = plan(U, v); return new THREE.Vector3(x, ch.h(U, v, k, t, flap), z); };
  return ch;
}

// cable-net lines: along-U lines at NV+1 values of v, along-v lines every 1/LU in U
export function netLines(parent, ch, { LU = 8, NV = 8, seg = 6, color = 0x2b3038, opacity = 1 } = {}) {
  const pairs = [];
  const nu = ch.N * LU;
  for (let k = 0; k <= NV; k++) for (let i = 0; i < nu * 2; i++) pairs.push([i / (2 * LU), k / NV, (i + 1) / (2 * LU), k / NV]);
  for (let i = 0; i <= nu; i++) for (let s = 0; s < seg; s++) pairs.push([i / LU, s / seg, i / LU, (s + 1) / seg]);
  const pos = new Float32Array(pairs.length * 6);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
  m.frustumCulled = false; parent.add(m);
  m.userData.update = (f) => {
    let o = 0;
    for (const [u0, v0, u1, v1] of pairs) {
      const a = f(u0, v0), b = f(u1, v1);
      pos[o++] = a.x; pos[o++] = a.y; pos[o++] = a.z; pos[o++] = b.x; pos[o++] = b.y; pos[o++] = b.z;
    }
    g.attributes.position.needsUpdate = true;
  };
  m.userData.pairs = pairs;
  return m;
}

// smooth surface skin (grid) updated from f(U, v)
export function skin(parent, ch, material, { RU = 10, RV = 10, v0 = 0, v1 = 1 } = {}) {
  const nu = ch.N * RU, nv = RV;
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; parent.add(m);
  const pos = g.attributes.position;
  m.userData.update = (f) => {
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = f((i / nu) * ch.N, v0 + (v1 - v0) * (j / nv)); pos.setXYZ(j * (nu + 1) + i, p.x, p.y, p.z);
    }
    pos.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// acrylic panels: separate inset quads, ordered by `order(U, v)` so drawRange reveals them in a wave
export function panels(parent, ch, material, { CU = 6, CV = 6, inset = 0.06, lift = 0.25, order = (U, v) => U + v } = {}) {
  const cells = [];
  for (let i = 0; i < ch.N * CU; i++) for (let j = 0; j < CV; j++) cells.push({ U0: i / CU, v0: j / CV, key: order((i + 0.5) / CU, (j + 0.5) / CV) });
  cells.sort((a, b) => a.key - b.key);
  const pos = [];
  for (const c of cells) {
    const du = 1 / CU, dv = 1 / CV, e = inset;
    const q = [[c.U0 + du * e, c.v0 + dv * e], [c.U0 + du * (1 - e), c.v0 + dv * e], [c.U0 + du * (1 - e), c.v0 + dv * (1 - e)], [c.U0 + du * e, c.v0 + dv * (1 - e)]]
      .map(([U, v]) => ch.p(Math.min(U, ch.N - 1e-6), v).add(new THREE.Vector3(0, lift, 0)));
    for (const k of [0, 1, 2, 0, 2, 3]) pos.push(q[k].x, q[k].y, q[k].z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = false; parent.add(m);
  m.userData.cells = cells.length;
  m.userData.reveal = k => { const n = Math.round(cells.length * Math.min(1, Math.max(0, k))); g.setDrawRange(0, n * 6); m.visible = n > 0; };
  return m;
}

export function tube(parent, pts, r, material) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 2, r, 6, false), material);
  m.castShadow = true; parent.add(m); return m;
}

// unit rod (y from 0..1) to be placed between two points each frame
export function unitRod(parent, r, material, r2 = r) {
  const geo = new THREE.CylinderGeometry(r2, r, 1, 8); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = true; parent.add(m); return m;
}
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _d.copy(B).sub(A); const len = _d.length();
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, Math.max(1e-3, len * k), 1);
  m.visible = k > 0.001;
}
